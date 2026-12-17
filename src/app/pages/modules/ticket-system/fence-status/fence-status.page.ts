import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Subscription } from 'rxjs';

import { NavController, Platform } from '@ionic/angular';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonButton,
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
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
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

  districts: string[] = [];

  taluks: string[] = [];

  selectedDistrict = 'all';

  selectedTaluk = 'all';

  loading = true;

  errorMessage = '';

  mapInitialized = false;

  geoJsonLoaded = false;
  viewMode: 'map' | 'list' = 'map';

  private subscriptions = new Subscription();

  constructor(
    private api: ApiService,
    private http: HttpClient,
    private platform: Platform,
    private navCtrl: NavController,

  ) { }

  // -----------------------------------------
  // INITIALIZE MAP
  // -----------------------------------------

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
      zoom: 7,
      zoomSnap: 0.1,        // Fractional zooming for pixel-perfect edge rendering
      zoomDelta: 0.5,
      minZoom: 5,
      maxZoom: 12,
      attributionControl: false,
      zoomControl: false    // Turned off default so your custom toolbar + / - buttons handle it
    });

    // Attribution control
    L.control.attribution({
      prefix:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);

    // Platform-specific map tiles
    const tileUrl = this.platform.is('ios')
      ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      maxZoom: 18
    }).addTo(this.map);

    this.markersLayer.addTo(this.map);

    this.mapInitialized = true;

    // Load geographical boundaries
    this.loadGeoJsonLayers();

    // Show district labels depending on zoom
    this.map.on('zoomend', () => {
      this.updateDistrictLabels();
    });
  }

  // -----------------------------------------
  // LOAD GEOJSON BOUNDARIES
  // -----------------------------------------

  loadGeoJsonLayers(): void {

    const geoJsonRequests = forkJoin({
      country: this.http.get<any>('assets/geojson/map_country.geojson'),
      districts: this.http.get<any>('assets/geojson/districts.geojson')
    });

    const sub = geoJsonRequests.subscribe({

      next: (data) => {

        if (!this.map) {
          return;
        }

        // Country boundary
        this.countryLayer = L.geoJSON(data.country, {
          style: () => ({
            color: '#303030',
            weight: 1.2,
            fillOpacity: 0
          })
        }).addTo(this.map);

        // District boundaries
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

        // Adjust map to fit phone screen size cleanly
        setTimeout(() => {
          if (this.map && this.districtLayer) {
            this.map.invalidateSize({ animate: false });

            const bounds = this.districtLayer.getBounds();
            if (bounds.isValid()) {
              this.map.fitBounds(bounds, {
                padding: [10, 10],
                animate: false
              });
            }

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

  // -----------------------------------------
  // DISTRICT LABELS
  // -----------------------------------------

  updateDistrictLabels(): void {

    if (!this.map || !this.districtLayer) {
      return;
    }

    this.labelMarkerLayer.clearLayers();

    const currentZoom = this.map.getZoom();
    const minZoomLevel = 8;

    if (currentZoom < minZoomLevel) {
      if (this.map.hasLayer(this.labelMarkerLayer)) {
        this.map.removeLayer(this.labelMarkerLayer);
      }
      return;
    }

    this.districtLayer.eachLayer((layer: any) => {

      const feature = layer.feature;
      const properties = feature?.properties || {};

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

  // -----------------------------------------
  // SAFE HTML TEXT
  // -----------------------------------------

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
  // FETCH TNDRRA STATIONS
  // -----------------------------------------

  fetchStations(): void {

    this.loading = true;
    this.errorMessage = '';

    const sub = this.api.getTndrraStationList().subscribe({

      next: (response: any[]) => {

        if (!Array.isArray(response)) {
          this.stations = [];
          this.filteredStations = [];
          this.loading = false;
          this.errorMessage = 'Invalid station API response.';
          return;
        }

        this.stations = response.filter((station: Station) => {
          const latitude = Number(station.latitude);
          const longitude = Number(station.longitude);

          return (
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= 8 &&
            latitude <= 14 &&
            longitude >= 76 &&
            longitude <= 81
          );
        });

        this.filteredStations = [...this.stations];

        this.districts = [
          ...new Set(
            this.stations
              .map(station => station.district_name)
              .filter(Boolean)
          )
        ].sort();

        this.selectedDistrict = 'all';
        this.selectedTaluk = 'all';

        this.updateTaluks();
        this.loading = false;
        this.displayMarkers();
      },

      error: (error) => {
        console.error('Station API Error:', error);
        this.loading = false;
        this.errorMessage =
          'Unable to load station locations. Please try again.';
      }

    });

    this.subscriptions.add(sub);
  }

  // -----------------------------------------
  // UPDATE TALUK DROPDOWN
  // -----------------------------------------

  updateTaluks(): void {

    const districtStations =
      this.selectedDistrict === 'all'
        ? this.stations
        : this.stations.filter(
          station => station.district_name === this.selectedDistrict
        );

    this.taluks = [
      ...new Set(
        districtStations
          .map(station => station.taluk_name)
          .filter(Boolean)
      )
    ].sort();

    if (!this.taluks.includes(this.selectedTaluk)) {
      this.selectedTaluk = 'all';
    }

    this.filterStations();
  }

  // -----------------------------------------
  // FILTER STATIONS
  // -----------------------------------------

  filterStations(): void {

    this.filteredStations = this.stations.filter(station => {
      const districtMatch =
        this.selectedDistrict === 'all' ||
        station.district_name === this.selectedDistrict;

      const talukMatch =
        this.selectedTaluk === 'all' ||
        station.taluk_name === this.selectedTaluk;

      return districtMatch && talukMatch;
    });

    this.displayMarkers();
  }

  // -----------------------------------------
  // DISPLAY STATION MARKERS
  // -----------------------------------------

  displayMarkers(): void {

    if (!this.mapInitialized || !this.map) {
      return;
    }

    this.markersLayer.clearLayers();

    const bounds: L.LatLngTuple[] = [];

    this.filteredStations.forEach(station => {

      const latitude = Number(station.latitude);
      const longitude = Number(station.longitude);

      const isARG =
        String(station.type || '').toUpperCase() === 'ARG';

      const marker = L.circleMarker(
        [latitude, longitude],
        {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: isARG ? '#1565a8' : '#e89b31',
          fillOpacity: 1
        }
      );

      // Popup content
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

      popup.append(
        title,
        district,
        taluk,
        code,
        type,
        basin,
        subbasin
      );

      marker.bindPopup(popup);
      marker.addTo(this.markersLayer);

      bounds.push([latitude, longitude]);
    });

    // Fit visible stations
    if (bounds.length > 0) {
      this.map.fitBounds(bounds, {
        padding: [30, 30],
        maxZoom: 10,
        animate: true
      });
    } else if (
      this.districtLayer &&
      this.districtLayer.getBounds().isValid()
    ) {
      this.map.fitBounds(this.districtLayer.getBounds(), {
        padding: [10, 10]
      });
    } else {
      this.map.setView([10.8505, 78.6500], 7);
    }

    this.updateDistrictLabels();
  }

  // -----------------------------------------
  // FOCUS SELECTED STATION
  // -----------------------------------------

  focusStation(station: Station): void {

    const latitude = Number(station.latitude);
    const longitude = Number(station.longitude);

    this.map.flyTo([latitude, longitude], 11, {
      duration: 1
    });

    this.markersLayer.eachLayer((layer: any) => {
      const position = layer.getLatLng();

      if (
        position.lat === latitude &&
        position.lng === longitude
      ) {
        layer.openPopup();
      }
    });
  }

  // -----------------------------------------
  // TOOLBAR ACTIONS: ZOOM IN / OUT / REFRESH / RESET
  // -----------------------------------------

  zoomIn(): void {
    if (this.map) {
      this.map.zoomIn(0.5);
    }
  }

  zoomOut(): void {
    if (this.map) {
      this.map.zoomOut(0.5);
    }
  }

  refreshData(): void {
    this.fetchStations();
    this.resetMap();
  }

  resetMap(): void {

    if (!this.map) {
      return;
    }

    this.map.closePopup();

    if (
      this.districtLayer &&
      this.districtLayer.getBounds().isValid()
    ) {
      this.map.invalidateSize({ animate: false });

      this.map.fitBounds(this.districtLayer.getBounds(), {
        padding: [10, 10],
        animate: true,
        duration: 0.5
      });
    } else {
      this.map.setView([10.8505, 78.6500], 7);
    }

    const currentZoom = this.map.getZoom();
    const minZoomLevel = 8;
    if (currentZoom < minZoomLevel && this.map.hasLayer(this.labelMarkerLayer)) {
      this.map.removeLayer(this.labelMarkerLayer);
    } else {
      this.updateDistrictLabels();
    }
  }

  // -----------------------------------------
  // IONIC PAGE RE-ENTRY
  // -----------------------------------------

  ionViewDidEnter(): void {
    if (this.mapInitialized && this.map) {
      setTimeout(() => {
        this.map.invalidateSize({ animate: false });
        if (this.districtLayer && this.districtLayer.getBounds().isValid()) {
          this.map.fitBounds(this.districtLayer.getBounds(), {
            padding: [10, 10],
            animate: false
          });
        }
        this.updateDistrictLabels();
      }, 200);
    }
  }

  // -----------------------------------------
  // CLEANUP
  // -----------------------------------------

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();

    if (this.mapInitialized && this.map) {
      this.map.remove();
      this.mapInitialized = false;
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
}