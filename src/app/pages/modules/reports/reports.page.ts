import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiService } from 'src/app/providers/api.service';
import { Platform } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FileOpener } from '@capacitor-community/file-opener';
import { catchError, forkJoin, of } from 'rxjs';


export interface DistrictItem {
  district_id: string;
  district_name: string;
  t_district_name: string;
  district_code: string;
  imd_nowcast_id: string;
  dr_agri_id: string;
  color_code: string;
  class: string;
}

export interface ReportItem {
  title: string;
  hazard: string;
  bulletin: string;
  districtCode: string;
  districtName: string;
  date: string;
  time: string;
  url: string;
}

@Component({
  selector: 'app-reports',
  templateUrl: './reports.page.html',
  styleUrls: ['./reports.page.scss'],
})
export class ReportsLogsComponent implements OnInit {


  private readonly REPORT_BASE_URL =
    'https://tnsmart.tnsdma.rimes.int/api/shared/daily_report/pdf/';
  private readonly HEATWAVE_BASE_URL =
    'https://tnsmart.tnsdma.rimes.int/api/shared/daily_report/heatwaveReportsPdf/';

  // API Data
  districts: DistrictItem[] = [];
  districtCodeMap: Record<string, string> = {};
  reports: ReportItem[] = [];
  filteredReports: ReportItem[] = [];

  // Default to 'ALL' so initial load shows the entire API response
  searchTitle = '';
  selectedHazard = 'ALL';
  selectedBulletin = 'ALL';
  selectedDistrictCode = 'ALL';
  selectedTime = 'ALL';
  selectedDate = '';

  // UI State
  isLoadingDistricts = false;
  isLoadingReports = false;
  showMobileFilters = false;
  errorMessage = '';
  toastMessage = '';

  showFilters: boolean = false;

  // Modals
  showPreviewModal = false;
  showShareModal = false;
  activeReport: ReportItem | null = null;
  safePreviewUrl: SafeResourceUrl | null = null;

  constructor(
    private http: HttpClient,
    private sanitizer: DomSanitizer,
    private api: ApiService,

  ) { }

  ngOnInit(): void {
    this.selectedDate = this.getTodayISO();
    this.getAllDistricts();
    this.loadReports();
  }

  get isLoading(): boolean {
    return this.isLoadingDistricts || this.isLoadingReports;
  }

  get displayDate(): string {
    return this.formatDisplayDate(this.selectedDate);
  }

  private getTodayISO(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private formatToDDMMYYYY(isoDate: string): string {
    const [y, m, d] = isoDate.split('-');
    return `${d}${m}${y}`;
  }

  private formatDisplayDate(isoDate: string): string {
    const dt = new Date(`${isoDate}T00:00:00`);
    return dt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.searchTitle.trim()) count++;
    if (this.selectedHazard !== 'ALL') count++;
    if (this.selectedBulletin !== 'ALL') count++;
    if (this.selectedDistrictCode !== 'ALL') count++;
    if (this.selectedTime !== 'ALL') count++;
    return count;
  }


  getAllDistricts(): void {
    this.isLoadingDistricts = true;
    this.api.get_all_district().subscribe({
      next: (res: any) => {
        this.districts = Array.isArray(res) ? res : [];
        this.districtCodeMap = {};
        this.districts.forEach((d) => {
          if (d.district_code && d.district_name) {
            this.districtCodeMap[d.district_code.toUpperCase()] = d.district_name;
          }
        });
        this.isLoadingDistricts = false;

        if (this.reports.length) {
          const ddmmyyyy = this.formatToDDMMYYYY(this.selectedDate);
          this.reports = this.reports.map((r) =>
            this.parseFilename(
              r.title,
              ddmmyyyy,
              r.hazard === 'Heatwave' ? this.HEATWAVE_BASE_URL : this.REPORT_BASE_URL,
              r.hazard === 'Heatwave' ? 'Heatwave' : 'Rainfall'
            )
          );
          this.applyFilters();
        }
      },
      error: (err) => {
        this.isLoadingDistricts = false;
        console.error('District API error:', err);
      },
    });
  }

  /**
   * 2. Fetch PDFs from daily_report/pdf/{DDMMYYYY}/ and show full response on load
   */
  loadReports(): void {
    this.isLoadingReports = true;
    this.errorMessage = '';
    const ddmmyyyy = this.formatToDDMMYYYY(this.selectedDate);

    const rainfall$ = this.api
      .getDailyReportsPdf(ddmmyyyy)
      .pipe(catchError(() => of([] as string[])));

    const heatwave$ = this.api
      .getHeatwaveReportsPdf(ddmmyyyy)
      .pipe(catchError(() => of([] as string[])));

    forkJoin({ rainfall: rainfall$, heatwave: heatwave$ }).subscribe({
      next: ({ rainfall, heatwave }) => {
        const rainfallFiles = Array.isArray(rainfall)
          ? rainfall.filter((f) => typeof f === 'string' && f.toLowerCase().endsWith('.pdf'))
          : [];

        const heatwaveFiles = Array.isArray(heatwave)
          ? heatwave.filter((f) => typeof f === 'string' && f.toLowerCase().endsWith('.pdf'))
          : [];

        const rainfallReports = rainfallFiles.map((file) =>
          this.parseFilename(file, ddmmyyyy, this.REPORT_BASE_URL, 'Rainfall')
        );

        const heatwaveReports = heatwaveFiles.map((file) =>
          this.parseFilename(file, ddmmyyyy, this.HEATWAVE_BASE_URL, 'Heatwave')
        );

        this.reports = [...rainfallReports, ...heatwaveReports];
        this.applyFilters();
        this.isLoadingReports = false;

        if (!this.reports.length) {
          const [y, m, d] = this.selectedDate.split('-');
          const formattedDate = `${d}-${m}-${y}`;
          this.errorMessage = `No reports found for ${this.displayDate} (${formattedDate}).`;
        }
      },
      error: (err) => {
        this.reports = [];
        this.filteredReports = [];
        this.isLoadingReports = false;
        const [y, m, d] = this.selectedDate.split('-');
        const formattedDate = `${d}-${m}-${y}`;
        this.errorMessage = `No reports found for ${this.displayDate} (${formattedDate}).`;
        console.error('Error loading PDFs:', err);
      },
    });
  }

  private parseFilename(
    filename: string,
    ddmmyyyy: string,
    baseUrl: string = this.REPORT_BASE_URL,
    forcedHazard?: 'Rainfall' | 'Heatwave'
  ): ReportItem {
    const lower = filename.toLowerCase();
    const hazard =
      forcedHazard ||
      (lower.includes('heatwave') || lower.includes('heat_wave') || lower.includes('heat')
        ? 'Heatwave'
        : 'Rainfall');
    const bulletin = lower.includes('seasonal') ? 'DSU' : 'DWO';

    const timeMatch = filename.match(/(\d{2})(AM|PM)/i);
    const time = timeMatch ? `${timeMatch[1]}:00 ${timeMatch[2].toUpperCase()}` : '';

    let districtCode = 'State';
    let districtName = 'State';

    if (!lower.includes('_state_')) {
      const codeMatch = filename.match(/_([A-Z]{3})_/);
      if (codeMatch) {
        districtCode = codeMatch[1].toUpperCase();
        districtName = this.districtCodeMap[districtCode] || districtCode;
      }
    }

    return {
      title: filename,
      hazard,
      bulletin,
      districtCode,
      districtName,
      date: this.displayDate,
      time,
      url: `${baseUrl}${ddmmyyyy}/${filename}`,
    };
  }


  applyFilters(): void {
    const q = this.searchTitle.trim().toLowerCase();

    this.filteredReports = this.reports.filter((r) => {
      if (q && !r.title.toLowerCase().includes(q) && !r.districtName.toLowerCase().includes(q)) {
        return false;
      }
      if (this.selectedHazard !== 'ALL' && r.hazard.toLowerCase() !== this.selectedHazard.toLowerCase()) {
        return false;
      }
      if (this.selectedBulletin !== 'ALL' && r.bulletin.toUpperCase() !== this.selectedBulletin.toUpperCase()) {
        return false;
      }
      if (this.selectedDistrictCode !== 'ALL') {
        if (this.selectedDistrictCode === 'State') {
          if (r.districtCode !== 'State') return false;
        } else if (r.districtCode.toUpperCase() !== this.selectedDistrictCode.toUpperCase()) {
          return false;
        }
      }
      if (this.selectedTime !== 'ALL' && r.time !== this.selectedTime) {
        return false;
      }
      return true;
    });
  }

  onDateChange(): void {
    this.loadReports();
  }

  resetFilters(): void {
    this.searchTitle = '';
    this.selectedHazard = 'ALL';
    this.selectedBulletin = 'ALL';
    this.selectedDistrictCode = 'ALL';
    this.selectedTime = 'ALL';
    this.applyFilters();
  }



  openShare(report: ReportItem): void {
    this.activeReport = report;
    this.showShareModal = true;
  }

  shareWhatsApp(report: ReportItem): void {
    const msg = encodeURIComponent(
      `TN-SMART ${report.hazard} Report (${report.districtName} - ${report.date} ${report.time}):\n${report.title}\n${report.url}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  }



  copyLink(): void {
    if (!this.activeReport) return;
    navigator.clipboard.writeText(this.activeReport.url).then(() => {
      this.showToast('PDF link copied!');
    });
  }

  async shareNative(): Promise<void> {
    if (!this.activeReport) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: this.activeReport.title,
          text: `TN-SMART ${this.activeReport.hazard} Report`,
          url: this.activeReport.url,
        });
      } catch { }
    } else {
      this.copyLink();
    }
  }

  closeModals(): void {
    this.showPreviewModal = false;
    this.showShareModal = false;
    this.showMobileFilters = false;
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => (this.toastMessage = ''), 2500);
  }

  handleRefresh(event: any): void {
    this.loadReports();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }


  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve(dataUrl.split(',')[1]); // Pure Base64 string
      };
      reader.readAsDataURL(blob);
    });
  }

  private async saveAndShareNativeFile(
    fileName: string,
    base64Data: string,
    mimeType: string
  ) {
    const platform = Capacitor.getPlatform();

    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });

    if (platform === 'android') {
      try {
        await FileOpener.open({
          filePath: saved.uri,
          contentType: mimeType,
          openWithDefault: false,
        });
      } catch (openErr) {
        console.warn('FileOpener failed, opening Share sheet:', openErr);
        await Share.share({
          title: fileName,
          url: saved.uri,
          dialogTitle: 'Open or Save Report',
        });
      }
    } else {
      try {
        await Share.share({
          title: fileName,
          url: saved.uri,
          dialogTitle: 'Save or Open Report',
        });
      } catch (shareErr) {
        console.log('Share sheet closed:', shareErr);
      }
    }
  }

  private triggerBlobDownload(blob: Blob, fileName: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }, 2000);
  }



  // async openPreview(report: ReportItem): Promise<void> {
  //   if (Capacitor.isNativePlatform()) {
  //     this.showToast('Opening PDF...');
  //     try {
  //       const result = await Filesystem.downloadFile({
  //         url: encodeURI(report.url),
  //         path: report.title,
  //         directory: Directory.Cache,
  //         recursive: true,
  //       });

  //       const fileUri = result.path || (await Filesystem.getUri({
  //         path: report.title,
  //         directory: Directory.Cache,
  //       })).uri;

  //       await FileOpener.open({
  //         filePath: fileUri,
  //         contentType: 'application/pdf',
  //         openWithDefault: false,
  //       });
  //     } catch (err: any) {
  //       console.error('Native preview failed:', err);
  //       this.showToast('Open failed: ' + (err?.message || 'error'));
  //     }
  //     return;
  //   }

  //   // Web: direct PDF URL (Google Docs Viewer fails on internal/restricted servers)
  //   this.activeReport = report;
  //   this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(report.url);
  //   this.showPreviewModal = true;
  // }

  // async downloadPdf(report: ReportItem): Promise<void> {
  //   this.showToast('Downloading PDF...');

  //   const fileName = report.title;
  //   const mimeType = 'application/pdf';

  //   try {
  //     if (Capacitor.isNativePlatform()) {
  //       const result = await Filesystem.downloadFile({
  //         url: encodeURI(report.url),
  //         path: fileName,
  //         directory: Directory.Documents,
  //         recursive: true,
  //       });

  //       const filePath = result.path || (await Filesystem.getUri({
  //         path: fileName,
  //         directory: Directory.Documents,
  //       })).uri;

  //       try {
  //         await FileOpener.open({
  //           filePath,
  //           contentType: mimeType,
  //           openWithDefault: false,
  //         });
  //       } catch (openErr) {
  //         await Share.share({
  //           title: fileName,
  //           url: filePath,
  //           dialogTitle: 'Open or Save Report',
  //         });
  //       }

  //       this.showToast('Saved to Documents!');
  //     } else {

  //       try {
  //         const blob = await this.http
  //           .get(report.url, { responseType: 'blob' })
  //           .toPromise();
  //         if (!blob) throw new Error('Empty response');
  //         this.triggerBlobDownload(blob, fileName);
  //       } catch {
  //         window.open(report.url, '_blank');
  //       }
  //       this.showToast('Opened!');
  //     }
  //   } catch (err: any) {
  //     console.error('Download failed:', err);
  //     this.showToast('Download failed: ' + (err?.message || 'error'));
  //   }
  // }


  // async openPreview(report: ReportItem): Promise<void> {
  //   if (Capacitor.isNativePlatform()) {
  //     this.showToast('Opening PDF...');
  //     try {
  //       const blob = await this.http
  //         .get(report.url, { responseType: 'blob' })
  //         .toPromise();
  //       if (!blob || blob.size === 0) throw new Error('Empty PDF received');

  //       const base64Data = await this.blobToBase64(blob);
  //       const saved = await Filesystem.writeFile({
  //         path: report.title,
  //         data: base64Data,
  //         directory: Directory.Cache,
  //         recursive: true,
  //       });

  //       try {
  //         await FileOpener.open({
  //           filePath: saved.uri,
  //           contentType: 'application/pdf',
  //           openWithDefault: false,
  //         });
  //       } catch (openErr) {
  //         console.warn('FileOpener failed, falling back to Share:', openErr);
  //         await Share.share({
  //           title: report.title,
  //           url: saved.uri,
  //           dialogTitle: 'Open PDF',
  //         });
  //       }
  //     } catch (err: any) {
  //       console.error('Native preview failed:', err);
  //       this.showToast('Open failed: ' + (err?.message || 'Unable to load PDF'));
  //     }
  //     return;
  //   }

  //   // Web preview
  //   this.activeReport = report;
  //   this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(report.url);
  //   this.showPreviewModal = true;
  // }

  // async downloadPdf(report: ReportItem): Promise<void> {
  //   this.showToast('Downloading PDF...');
  //   const fileName = report.title;
  //   const mimeType = 'application/pdf';

  //   try {
  //     const blob = await this.http
  //       .get(report.url, { responseType: 'blob' })
  //       .toPromise();
  //     if (!blob || blob.size === 0) throw new Error('Empty PDF received');

  //     if (Capacitor.isNativePlatform()) {
  //       const base64Data = await this.blobToBase64(blob);
  //       await this.saveAndShareNativeFile(fileName, base64Data, mimeType);
  //       this.showToast('Saved to Documents!');
  //     } else {
  //       this.triggerBlobDownload(blob, fileName);
  //       this.showToast('Download completed!');
  //     }
  //   } catch (err: any) {
  //     console.error('Download failed:', err);

  //     // Web fallback if CORS blocks blob fetch
  //     if (!Capacitor.isNativePlatform()) {
  //       window.open(report.url, '_blank');
  //       this.showToast('Opened in new tab');
  //     } else {
  //       this.showToast('Download failed: ' + (err?.message || 'error'));
  //     }
  //   }
  // }


  private getSafeFileName(title: string): string {
    const clean = (title || 'report.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    return clean.toLowerCase().endsWith('.pdf') ? clean : `${clean}.pdf`;
  }

  private async fetchValidPdfBlob(url: string): Promise<Blob> {
    const blob = await this.http
      .get(encodeURI(url), { responseType: 'blob' })
      .toPromise();

    if (!blob || blob.size === 0) {
      throw new Error('Empty PDF received from server');
    }

    // Reject HTML error pages returned with HTTP 200
    if (blob.type && blob.type.includes('text/html')) {
      throw new Error('Report file is not available on the server');
    }

    return blob;
  }


  async openPreview(report: ReportItem): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      this.activeReport = report;
      this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(encodeURI(report.url));
      this.showPreviewModal = true;
      return;
    }

    this.showToast('Opening PDF...');
    try {
      const safeName = this.getSafeFileName(report.title);
      const blob = await this.fetchPdfWithRetry(report.url);
      const base64Data = await this.blobToBase64(blob);

      const saved = await Filesystem.writeFile({
        path: safeName,
        data: base64Data,
        directory: Directory.Cache,
        recursive: true,
      });

      try {
        await FileOpener.open({
          filePath: saved.uri,
          contentType: 'application/pdf',
          openWithDefault: false,
        });
      } catch {
        await Share.share({
          title: safeName,
          url: saved.uri,
          dialogTitle: 'Open PDF',
        });
      }
    } catch (err: any) {
      console.error('Native preview failed:', err);
      this.showToast('Could not open PDF: ' + (err?.message || 'Please try again'));
    }
  }

  async downloadPdf(report: ReportItem): Promise<void> {
    this.showToast('Downloading PDF...');
    const safeName = this.getSafeFileName(report.title);
    const mimeType = 'application/pdf';

    try {
      const blob = await this.fetchPdfWithRetry(report.url);

      if (Capacitor.isNativePlatform()) {
        const base64Data = await this.blobToBase64(blob);
        await this.saveAndShareNativeFile(safeName, base64Data, mimeType);
        this.showToast('Saved to Documents!');
      } else {
        this.triggerBlobDownload(blob, safeName);
        this.showToast('Download completed!');
      }
    } catch (err: any) {
      console.error('Download failed:', err);
      if (!Capacitor.isNativePlatform()) {
        window.open(encodeURI(report.url), '_blank');
        this.showToast('Opened PDF in a new tab');
      } else {
        this.showToast('Download failed: ' + (err?.message || 'Please try again'));
      }
    }
  }

  private async fetchPdfWithRetry(url: string): Promise<Blob> {
    try {
      return await this.fetchValidPdfBlob(url);
    } catch (firstErr) {
      // One quick retry for flaky mobile networks
      return await this.fetchValidPdfBlob(url);
    }
  }
}