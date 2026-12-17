import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';

import {
  NavController,
  Platform,
  IonContent,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonIcon,
  IonSpinner
} from '@ionic/angular/standalone';

import { TranslateModule } from '@ngx-translate/core';
import * as L from 'leaflet';

import { ApiService } from 'src/app/providers/api.service';

interface Station {
  district_name: string;
  district_name_ta: string;
  district_id: number;

  taluk_name: string;
  taluk_name_ta: string;
  taluk_id: number;

  firka_name: string;
  block_name: string;

  location_name: string;
  location_name_ta: string;

  station_code: string;
  station_id: string;
  location_id: number;

  latitude: number;
  longitude: number;

  code: string;
  type: string;

  basin_name: string;
  subbasin_name: string;
}

@Component({
  selector: 'app-fence-status',
  standalone: true,
  templateUrl: './fence-status.page.html',
  styleUrls: ['./fence-status.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    IonContent,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonIcon,
    IonSpinner
  ]
})
export class FenceStatusPage implements AfterViewInit, OnDestroy {

  map!: L.Map;
  markersLayer = L.layerGroup();
  labelMarkerLayer = L.layerGroup();
  districtLayer!: L.GeoJSON;
  countryLayer!: L.GeoJSON;

  stations: Station[] = [];
  filteredStations: Station[] = [];
  displayedStations: Station[] = []; // Paginated slice for smooth bottom sheet scrolling

  districts: string[] = [];
  taluks: string[] = [];

  selectedDistrict = 'all';
  selectedTaluk = 'all';
  expandedDistrict: string | null = null;

  loading = true;
  errorMessage = '';
  mapInitialized = false;
  geoJsonLoaded = false;

  viewMode: 'map' | 'list' = 'map';
  showFilters = false;

  lang = localStorage.getItem('language') || 'en';
  selectedSource: 'all' | 'TNDRRA' | 'RTFF' | 'GCC' | 'Revenue-SRG' = 'all';
  sortColumn: 'district_name' | 'taluk_name' | 'firka_name' | 'location_name' | 'source' | 'type' = 'district_name';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Pagination to prevent UI hang
  visibleCount = 30;
  readonly pageSize = 30;

  sourceSummary = {
    tndrra: { arg: 0, aws: 0, srg: 0, other: 0 },
    rtff: { arg: 0, aws: 0, srg: 0, other: 0 },
    gcc: { arg: 0, aws: 0, srg: 0, other: 0 },
    revenueSrg: { arg: 0, aws: 0, srg: 0, other: 0 }
  };

  departments: string[] = ['TNDRRA', 'RTFF', 'GCC', 'Revenue-SRG'];
  stationTypes: string[] = [];

  // Multi-select filter state (used by the centered popup)
  selectedDepartments: string[] = [];
  selectedDistricts: string[] = [];
  selectedTaluks: string[] = [];
  selectedTypes: string[] = [];

  // Temporary draft state inside popup (so Cancel/backdrop doesn't break current view)
  tempDepartments: string[] = [];
  tempDistricts: string[] = [];
  tempTaluks: string[] = [];
  tempTypes: string[] = [];

  private subscriptions = new Subscription();

  constructor(
    private api: ApiService,
    private http: HttpClient,
    private platform: Platform,
    private navCtrl: NavController
  ) { }

  ngAfterViewInit(): void {
    this.initializeMap();
    this.fetchStations();
  }

  // -----------------------------------------
  // MAP INITIALIZATION
  // -----------------------------------------

  initializeMap(): void {
    if (this.mapInitialized) {
      return;
    }

    this.map = L.map('stationMap', {
      center: [10.8505, 78.6500],
      zoom: 7.5,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      minZoom: 5,
      maxZoom: 12,
      attributionControl: false,
      zoomControl: false,
      preferCanvas: true
    });

    L.control.attribution({
      prefix: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);

    const tileUrl = this.platform.is('ios')
      ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      maxZoom: 18
    }).addTo(this.map);

    this.markersLayer.addTo(this.map);
    this.mapInitialized = true;

    this.loadGeoJsonLayers();

    this.map.on('zoomend', () => {
      this.updateDistrictLabels();
    });
  }

  // -----------------------------------------
  // LOAD GEOJSON BOUNDARIES
  // -----------------------------------------

  get activeFilterCount(): number {
    return (
      this.selectedDepartments.length +
      this.selectedDistricts.length +
      this.selectedTaluks.length +
      this.selectedTypes.length
    );
  }

  loadGeoJsonLayers(): void {
    const geoJsonRequests = forkJoin({
      country: this.http.get<any>('assets/geojson/map_country.geojson'),
      districts: this.http.get<any>('assets/geojsons/district_tn_new.geojson')
    });

    const sub = geoJsonRequests.subscribe({
      next: (data) => {
        if (!this.map) {
          return;
        }

        this.countryLayer = L.geoJSON(data.country, {
          style: () => ({
            color: '#303030',
            weight: 1.2,
            fillOpacity: 0
          })
        }).addTo(this.map);

        this.districtLayer = L.geoJSON(data.districts, {
          style: () => ({
            color: '#505050',
            weight: 1,
            opacity: 0.85,
            fillColor: '#dce8f2',
            fillOpacity: 0.18
          })
        }).addTo(this.map);

        this.geoJsonLoaded = true;

        setTimeout(() => {
          if (this.map && this.districtLayer) {
            this.map.invalidateSize({ animate: false });
            this.fitToDistrictBounds(false);
            this.updateDistrictLabels();
            this.displayMarkers();
          }
        }, 200);
      },
      error: (error) => {
        console.error('GeoJSON loading error:', error);
        this.geoJsonLoaded = false;
        this.displayMarkers();
      }
    });

    this.subscriptions.add(sub);
  }

  private fitToDistrictBounds(animate: boolean): void {
    if (!this.map || !this.districtLayer) {
      return;
    }

    const bounds = this.districtLayer.getBounds();
    if (!bounds.isValid()) {
      return;
    }

    if (animate) {
      this.map.flyToBounds(bounds, {
        padding: [10, 10],
        maxZoom: 10,
        duration: 0.7,
        easeLinearity: 0.25
      });
    } else {
      this.map.fitBounds(bounds, {
        padding: [10, 10],
        maxZoom: 10,
        animate: false
      });
    }
  }

  // -----------------------------------------
  // DISTRICT LABELS
  // -----------------------------------------

  updateDistrictLabels(): void {
    if (!this.map || !this.districtLayer) {
      return;
    }

    this.labelMarkerLayer.clearLayers();

    if (this.map.getZoom() < 8) {
      if (this.map.hasLayer(this.labelMarkerLayer)) {
        this.map.removeLayer(this.labelMarkerLayer);
      }
      return;
    }

    this.districtLayer.eachLayer((layer: any) => {
      const properties = layer.feature?.properties || {};
      const districtName =
        properties.district_name ||
        properties.DISTRICT ||
        properties.District ||
        properties.district ||
        properties.dtname ||
        properties.ed_distric_name ||
        '';

      if (!districtName) {
        return;
      }

      const center = layer.getBounds().getCenter();
      const labelIcon = L.divIcon({
        className: 'district-label-icon',
        html: `<span>${this.escapeHtml(String(districtName))}</span>`,
        iconSize: [110, 28],
        iconAnchor: [55, 14]
      });

      L.marker(center, {
        icon: labelIcon,
        interactive: false
      }).addTo(this.labelMarkerLayer);
    });

    if (!this.map.hasLayer(this.labelMarkerLayer)) {
      this.labelMarkerLayer.addTo(this.map);
    }
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: { [key: string]: string } = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return entities[character];
    });
  }

  // -----------------------------------------
  // FETCH TNDRRA STATIONS (Excludes IMD)
  // -----------------------------------------

  fetchStations(): void {
    this.loading = true;
    this.errorMessage = '';

    const sub = this.api.getTndrraStationList().pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (response: any[]) => {
        if (!Array.isArray(response)) {
          this.stations = [];
          this.filteredStations = [];
          this.displayedStations = [];
          this.errorMessage = 'Invalid station API response.';
          return;
        }

        this.stations = response.filter((station: Station) => {
          const latitude = Number(station.latitude);
          const longitude = Number(station.longitude);

          // Exclude IMD stations from map & bottom sheet
          if (this.getStationSource(station).toUpperCase().includes('IMD')) {
            return false;
          }

          return (
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= 8 &&
            latitude <= 14 &&
            longitude >= 76 &&
            longitude <= 81
          );
        });

        this.calculateSourceSummary();
        this.selectedSource = 'all';
        this.districts = [
          ...new Set(this.stations.map(s => s.district_name).filter(Boolean))
        ].sort();

        this.departments = [
          ...new Set(this.stations.map(s => this.getStationSource(s)).filter(Boolean))
        ].sort((a, b) => {
          const indexA = this.departments.indexOf(a);
          const indexB = this.departments.indexOf(b);

          if (indexA === -1 && indexB === -1) return a.localeCompare(b);
          if (indexA === -1) return 1;
          if (indexB === -1) return -1;
          return indexA - indexB;
        });

        this.stationTypes = [
          ...new Set(
            this.stations
              .map(s => String(s.type || '').trim().toUpperCase())
              .filter(Boolean)
          )
        ].sort();

        this.expandedDistrict = null;
        this.selectedDistrict = 'all';
        this.selectedTaluk = 'all';

        // Single call (removed duplicate)
        this.updateTaluks();
      },
      error: (error) => {
        console.error('Station API Error:', error);
        this.errorMessage = 'Unable to load station locations. Please try again.';
      }
    });

    this.subscriptions.add(sub);
  }

  // -----------------------------------------
  // FILTERS & PAGINATION
  // -----------------------------------------




  loadMoreStations(): void {
    this.visibleCount += this.pageSize;
    this.displayedStations = this.filteredStations.slice(0, this.visibleCount);
  }

  trackByStation(_index: number, station: Station): string {
    return station.station_code || `${station.latitude}-${station.longitude}`;
  }

  // -----------------------------------------
  // SOURCE HELPER (Excludes IMD)
  // -----------------------------------------

  getStationSource(station: any): string {
    const raw = (station.source || station.agency || station.code || 'TNDRRA')
      .toString()
      .trim()
      .toUpperCase();

    if (raw.includes('RTFF')) return 'RTFF';
    if (raw.includes('GCC')) return 'GCC';
    if (raw.includes('SRG') || raw.includes('REVENUE')) return 'Revenue-SRG';
    if (raw.includes('IMD')) return 'IMD';
    return 'TNDRRA';
  }


  private calculateSourceSummary(): void {
    const summary = {
      tndrra: { arg: 0, aws: 0, srg: 0, other: 0 },
      rtff: { arg: 0, aws: 0, srg: 0, other: 0 },
      gcc: { arg: 0, aws: 0, srg: 0, other: 0 },
      revenueSrg: { arg: 0, aws: 0, srg: 0, other: 0 }
    };

    this.stations.forEach(station => {
      const src = this.getStationSource(station);
      const type = String(station.type || '').trim().toUpperCase();

      const target =
        src === 'TNDRRA' ? summary.tndrra :
          src === 'RTFF' ? summary.rtff :
            src === 'GCC' ? summary.gcc :
              src === 'Revenue-SRG' ? summary.revenueSrg :
                null;

      if (!target) {
        return;
      }

      if (type === 'ARG' || (src === 'GCC' && type === 'GCC')) {
        target.arg++;

      } else if (type === 'AWS') {
        target.aws++;
      } else if (type === 'SRG') {
        target.srg++;
      } else {
        target.other++;
        // if (src === 'GCC') {
        //   console.log('Other GCC station type:', station.station_code, station.type, station);
        // }
      }
    });

    this.sourceSummary = summary;
  }



  sortBy(column: 'district_name' | 'taluk_name' | 'firka_name' | 'location_name' | 'source' | 'type'): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applySort();
    this.visibleCount = this.pageSize;
    this.displayedStations = this.filteredStations.slice(0, this.visibleCount);
  }

  private applySort(): void {
    const dir = this.sortDirection === 'asc' ? 1 : -1;
    this.filteredStations.sort((a, b) => {
      const valA = this.sortColumn === 'source'
        ? this.getStationSource(a)
        : String(a[this.sortColumn] || '');
      const valB = this.sortColumn === 'source'
        ? this.getStationSource(b)
        : String(b[this.sortColumn] || '');

      return valA.localeCompare(valB) * dir;
    });
  }

  // -----------------------------------------
  // DISPLAY MARKERS (38 District Bubbles -> Expand)
  // -----------------------------------------

  displayMarkers(animate = false): void {
    if (!this.mapInitialized || !this.map) {
      return;
    }

    this.markersLayer.clearLayers();

    if (this.selectedDistrict !== 'all' || this.expandedDistrict) {
      const targetDistrict = this.selectedDistrict !== 'all'
        ? this.selectedDistrict
        : this.expandedDistrict!;
      this.renderStationsForDistrict(targetDistrict);
      return;
    }

    this.renderDistrictBubbles(animate);
  }

  private renderDistrictBubbles(animate = false): void {
    const grouped = new Map<string, Station[]>();

    this.filteredStations.forEach(station => {
      const key = (station.district_name || 'Unknown').trim();
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(station);
    });

    const bounds: L.LatLngTuple[] = [];

    grouped.forEach((stations, districtName) => {
      const avgLat = stations.reduce((sum, s) => sum + Number(s.latitude), 0) / stations.length;
      const avgLng = stations.reduce((sum, s) => sum + Number(s.longitude), 0) / stations.length;
      const count = stations.length;

      const bubbleIcon = L.divIcon({
        className: 'district-count-bubble',
        html: `<div class="bubble-inner"><span class="bubble-count">${count}</span></div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const bubbleMarker = L.marker([avgLat, avgLng], { icon: bubbleIcon });
      bubbleMarker.on('click', () => {
        this.expandedDistrict = districtName;
        this.selectedDistrict = districtName;
        this.updateTaluks();
      });

      bubbleMarker.addTo(this.markersLayer);
      bounds.push([avgLat, avgLng]);
    });

    if (this.districtLayer && this.districtLayer.getBounds().isValid()) {
      this.fitToDistrictBounds(animate);
    } else if (bounds.length > 0) {
      this.map.flyToBounds(L.latLngBounds(bounds), {
        padding: [10, 10],
        maxZoom: 10,
        duration: animate ? 0.7 : 0
      });
    }

    this.updateDistrictLabels();
  }

  private renderStationsForDistrict(districtName: string): void {
    const districtStations = this.filteredStations.filter(
      s => (s.district_name || '').trim() === districtName.trim()
    );

    const bounds: L.LatLngTuple[] = [];

    districtStations.forEach(station => {
      const latitude = Number(station.latitude);
      const longitude = Number(station.longitude);
      const isARG = String(station.type || '').toUpperCase() === 'ARG';

      const stationType = String(station.type || '').trim().toUpperCase();
      const markerColor =
        stationType === 'ARG' ? '#2563eb' :  // Royal Blue
          stationType === 'AWS' ? '#ea580c' :  // Vibrant Orange
            stationType === 'SRG' ? '#eab308' :  // Bright Yellow
              '#64748b';                           // Soft Gray (Other / GCC)

      const marker = L.circleMarker([latitude, longitude], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: markerColor,
        fillOpacity: 1
      });

      const popup = document.createElement('div');
      popup.className = 'station-popup';

      const title = document.createElement('strong');
      title.textContent = station.location_name || 'Station';

      const district = document.createElement('div');
      district.textContent = `District: ${station.district_name || '-'}`;

      const taluk = document.createElement('div');
      taluk.textContent = `Taluk: ${station.taluk_name || '-'}`;

      const code = document.createElement('div');
      code.textContent = `Station Code: ${station.station_code || '-'}`;

      const type = document.createElement('div');
      type.textContent = `Type: ${station.type || '-'}`;

      const basin = document.createElement('div');
      basin.textContent = `Basin: ${station.basin_name || '-'}`;

      const subbasin = document.createElement('div');
      subbasin.textContent = `Sub Basin: ${station.subbasin_name || '-'}`;

      popup.append(title, district, taluk, code, type, basin, subbasin);

      marker.bindPopup(popup);
      marker.addTo(this.markersLayer);
      bounds.push([latitude, longitude]);
    });

    if (bounds.length > 0) {
      this.map.flyToBounds(L.latLngBounds(bounds), {
        padding: [40, 40],
        maxZoom: 11,
        duration: 0.7,
        easeLinearity: 0.25
      });
    }

    this.updateDistrictLabels();
  }

  // -----------------------------------------
  // FOCUS & MAP CONTROLS
  // -----------------------------------------

  focusStation(station: Station): void {
    const latitude = Number(station.latitude);
    const longitude = Number(station.longitude);

    if (station.district_name) {
      this.expandedDistrict = station.district_name;
      this.selectedDistrict = station.district_name;
      this.updateTaluks();
    }

    this.map.flyTo([latitude, longitude], 11, { duration: 0.8 });

    setTimeout(() => {
      this.markersLayer.eachLayer((layer: any) => {
        if (typeof layer.getLatLng === 'function') {
          const pos = layer.getLatLng();
          if (pos.lat === latitude && pos.lng === longitude) {
            layer.openPopup();
          }
        }
      });
    }, 300);
  }

  zoomIn(): void {
    if (this.map) this.map.zoomIn(0.5);
  }

  zoomOut(): void {
    if (this.map) this.map.zoomOut(0.5);
  }

  refreshData(): void {
    this.fetchStations();
    this.resetMap();
  }

  resetMap(): void {
    if (!this.map) return;

    this.map.closePopup();
    this.expandedDistrict = null;
    this.selectedDistrict = 'all';
    this.selectedTaluk = 'all';
    this.selectedSource = 'all';

    this.taluks = [
      ...new Set(this.stations.map(s => s.taluk_name).filter(Boolean))
    ].sort();
    this.filteredStations = [...this.stations];
    this.visibleCount = this.pageSize;
    this.displayedStations = this.filteredStations.slice(0, this.visibleCount);

    this.displayMarkers(true);
  }

  ionViewDidEnter(): void {
    if (this.mapInitialized && this.map) {
      setTimeout(() => {
        this.map.invalidateSize({ animate: false });
        if (this.districtLayer && this.districtLayer.getBounds().isValid() && !this.expandedDistrict) {
          this.fitToDistrictBounds(false);
        }
        this.updateDistrictLabels();
      }, 200);
    }
  }

  goBack(): void {
    this.navCtrl.navigateBack('/home');
  }

  switchView(mode: 'map' | 'list'): void {
    this.viewMode = mode;
    if (mode === 'map' && this.map) {
      setTimeout(() => {
        this.map.invalidateSize({ animate: false });
      }, 100);
    }
  }

  focusStationFromList(station: Station): void {
    this.viewMode = 'map';
    setTimeout(() => {
      this.map.invalidateSize({ animate: false });
      this.focusStation(station);
    }, 150);
  }



  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.mapInitialized && this.map) {
      this.map.remove();
      this.mapInitialized = false;
    }
  }


  get legendArgCount(): number {
    return this.filteredStations.filter(
      s => String(s.type || '').trim().toUpperCase() === 'ARG'
    ).length;
  }

  get legendAwsCount(): number {
    return this.filteredStations.filter(
      s => String(s.type || '').trim().toUpperCase() === 'AWS'
    ).length;
  }

  get legendSrgCount(): number {
    return this.filteredStations.filter(
      s => String(s.type || '').trim().toUpperCase() === 'SRG'
    ).length;
  }

  get legendOtherCount(): number {
    return (
      this.filteredStations.length -
      this.legendArgCount -
      this.legendAwsCount -
      this.legendSrgCount
    );
  }



  // Open / close centered filter popup
  toggleFilters(): void {
    if (!this.showFilters) {
      // Load current active filters into draft state
      this.tempDepartments = [...this.selectedDepartments];
      this.tempDistricts = [...this.selectedDistricts];
      this.tempTaluks = [...this.selectedTaluks];
      this.tempTypes = [...this.selectedTypes];
      this.updateTaluksForTempDistricts();
    }
    this.showFilters = !this.showFilters;
  }

  closeFilterPopup(): void {
    this.showFilters = false;
  }

  onTempDistrictChange(): void {
    this.updateTaluksForTempDistricts();
  }

  private updateTaluksForTempDistricts(): void {
    const pool =
      this.tempDistricts.length === 0
        ? this.stations
        : this.stations.filter(s => this.tempDistricts.includes(s.district_name));

    this.taluks = [
      ...new Set(pool.map(s => s.taluk_name).filter(Boolean))
    ].sort();

    // Remove any selected taluks that no longer belong to the chosen districts
    this.tempTaluks = this.tempTaluks.filter(t => this.taluks.includes(t));
  }

  applyPopupFilters(): void {
    this.selectedDepartments = [...this.tempDepartments];
    this.selectedDistricts = [...this.tempDistricts];
    this.selectedTaluks = [...this.tempTaluks];
    this.selectedTypes = [...this.tempTypes];

    // Sync legacy single-select fields for map bubbles & active chip
    if (this.selectedDistricts.length === 1) {
      this.selectedDistrict = this.selectedDistricts[0];
      this.expandedDistrict = this.selectedDistricts[0];
    } else {
      this.selectedDistrict = 'all';
      this.expandedDistrict = null;
    }

    if (this.selectedDepartments.length === 1) {
      const dept = this.selectedDepartments[0] as any;
      this.selectedSource = dept;
    } else {
      this.selectedSource = 'all';
    }

    this.showFilters = false;
    this.filterStations();
  }

  clearFilters(): void {
    this.tempDepartments = [];
    this.tempDistricts = [];
    this.tempTaluks = [];
    this.tempTypes = [];

    this.selectedDepartments = [];
    this.selectedDistricts = [];
    this.selectedTaluks = [];
    this.selectedTypes = [];

    this.expandedDistrict = null;
    this.selectedDistrict = 'all';
    this.selectedTaluk = 'all';
    this.selectedSource = 'all';

    this.taluks = [
      ...new Set(this.stations.map(s => s.taluk_name).filter(Boolean))
    ].sort();

    this.filterStations();
  }

  updateTaluks(): void {
    if (this.selectedDistrict === 'all') {
      this.expandedDistrict = null;
      this.selectedDistricts = [];
    } else {
      this.selectedDistricts = [this.selectedDistrict];
    }

    const districtStations =
      this.selectedDistricts.length === 0
        ? this.stations
        : this.stations.filter(s => this.selectedDistricts.includes(s.district_name));

    this.taluks = [
      ...new Set(districtStations.map(s => s.taluk_name).filter(Boolean))
    ].sort();

    if (!this.taluks.includes(this.selectedTaluk)) {
      this.selectedTaluk = 'all';
    }

    this.filterStations();
  }

  filterStations(): void {
    this.filteredStations = this.stations.filter(station => {
      const dept = this.getStationSource(station);
      const type = String(station.type || '').trim().toUpperCase();

      const deptMatch =
        this.selectedDepartments.length === 0 ||
        this.selectedDepartments.includes(dept);

      const districtMatch =
        this.selectedDistricts.length === 0 ||
        this.selectedDistricts.includes(station.district_name);

      const talukMatch =
        this.selectedTaluks.length === 0 ||
        this.selectedTaluks.includes(station.taluk_name);

      const typeMatch =
        this.selectedTypes.length === 0 ||
        this.selectedTypes.includes(type);

      return deptMatch && districtMatch && talukMatch && typeMatch;
    });

    this.applySort();
    this.visibleCount = this.pageSize;
    this.displayedStations = this.filteredStations.slice(0, this.visibleCount);
    this.displayMarkers();
  }

  selectSource(source: 'all' | 'TNDRRA' | 'RTFF' | 'GCC' | 'Revenue-SRG'): void {
    if (this.selectedSource === source || source === 'all') {
      this.selectedSource = 'all';
      this.selectedDepartments = [];
    } else {
      this.selectedSource = source;
      this.selectedDepartments = [source];
    }
    this.filterStations();
  }
}