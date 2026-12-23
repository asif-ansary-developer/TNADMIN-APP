import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from 'src/app/providers/api.service';
import * as moment from 'moment';
import * as XLSX from 'xlsx';
import { ActionSheetController, IonContent, LoadingController, ToastController } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';

import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FileOpener } from '@capacitor-community/file-opener';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { finalize, forkJoin, Subscription, timeout } from 'rxjs';


@Component({
  selector: 'app-ticket-inbox',
  templateUrl: './ticket-inbox.page.html',
  styleUrls: ['./ticket-inbox.page.scss'],
})

export class TicketInboxPage implements OnInit {

  @ViewChild(IonContent) content: IonContent;
  role: string;
  username: string;

  // Data & Pagination
  tickets: any[] = [];
  districtsList: any[] = [];
  loading: boolean = true;
  exporting: boolean = false;
  currentPage: number = 1;
  noMoreData: boolean = false;
  totalCount: number = 0;



  private exportTimeoutHandle: any;



  exportElapsedText: string = '00:00';

  private exportTimerInterval: any;
  private exportStartTime: number = 0;

  exportCancelled: boolean = false;
  exportStatusText: string = '';
  exportProgress: number = 0; // 0 to 100
  exportFailed: boolean = false;
  private activeExportSub?: Subscription;


  todayDate: string = moment().format('YYYY-MM-DD');
  showDistrictModal: boolean = false;
  districtSearchTerm: string = '';

  showExportModal: boolean = false;
  private activeLoadSub?: Subscription;
  // Dropdown 1: Ticket Scope
  selectedScope: string = 'all';
  scopeOptions: { label: string; value: string }[] = [];

  // Dropdown 2: Payment Type
  selectedPayment: string = 'all'; // 'all' | '1' | '0'

  // Dropdown 3: District Wise
  selectedDistrict: string = 'all'; // 'all' or specific district_id

  // Dropdown 4: Closure Details
  selectedClosure: string = 'all'; // 'all' | 'closure_open' | 'closure_closed'
  selectedSort: string = 'date_desc';

  // Quick SLA Status Chips
  selectedStatus: string = 'all'; // 'all' | 'new_24h' | 'pending_3d' | 'expired_3d' | 'closed'
  statusOptions: { label: string; value: string; count: number | null }[] = [
    { label: 'All', value: 'all', count: null },
    { label: 'New', value: 'new_24h', count: null },
    { label: 'Pending', value: 'pending_3d', count: null },
    { label: 'Expired', value: 'expired_3d', count: null },
    { label: 'Closed', value: 'closed', count: null },
  ];

  // Date & Month Filters
  showFilterDrawer: boolean = false;
  dateFilterMode: 'range' | 'month' = 'range';
  fromDate: string = '';
  toDate: string = '';
  selectedMonth: number | '' = '';
  selectedYear: number = new Date().getFullYear();
  monthsList = [
    { value: 1, name: 'January' },
    { value: 2, name: 'February' },
    { value: 3, name: 'March' },
    { value: 4, name: 'April' },
    { value: 5, name: 'May' },
    { value: 6, name: 'June' },
    { value: 7, name: 'July' },
    { value: 8, name: 'August' },
    { value: 9, name: 'September' },
    { value: 10, name: 'October' },
    { value: 11, name: 'November' },
    { value: 12, name: 'December' },
  ];
  yearsList: number[] = [2024, 2025, 2026];

  // Search & Image Preview
  searchTerm: string = '';
  previewImageSrc: string = '';
  previewTicketId: string = '';
  _moment = moment;

  constructor(private api: ApiService,
    private router: Router,
    private actionSheetCtrl: ActionSheetController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController
  ) {
    this.role = localStorage.getItem('role') || '';
    this.username = localStorage.getItem('username') || '';

    this.initRoleScopes();
  }

  ngOnInit() {
    this.loadDistricts();

  }

  ionViewDidEnter() {
    this.resetAndLoad();
  }



  initRoleScopes() {
    if (this.role === '1') {
      this.selectedPayment = 'all';
      this.scopeOptions = [
        { label: 'All Tickets', value: 'all' },
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Assigned Tickets', value: 'assigned_tickets' },
        { label: 'Unassigned Tickets', value: 'unassigned_tickets' },
        { label: 'Closure Tickets', value: 'closure_tickets' },
      ];
      this.selectedScope = 'all';
    } else if (this.role === 'ven') {
      this.selectedPayment = '1';
      this.scopeOptions = [
        { label: 'Related Tickets', value: 'related_tickets' },
        { label: 'Assigned Tickets', value: 'assigned_tickets' },
        { label: 'Raised Tickets', value: 'raised_tickets' },

      ];
      this.selectedScope = 'related_tickets';
    } else if (this.role === '96') {
      this.selectedPayment = '1';
      this.scopeOptions = [
        { label: 'District Tickets', value: 'district_tickets' },
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Related Tickets', value: 'related_tickets' },
      ];
      this.selectedScope = 'district_tickets';
    } else {
      this.selectedPayment = '1';
      this.scopeOptions = [
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Related Tickets', value: 'related_tickets' },
      ];
      this.selectedScope = 'raised_tickets';
    }
  }

  // onDistrictChange() {
  //   if (this.selectedDistrict !== 'all') {
  //     this.selectedScope = 'district_tickets';
  //   } else if (this.selectedScope === 'district_tickets') {
  //     this.selectedScope = this.role === '1' ? 'all' : 'raised_tickets';
  //   }
  //   this.resetAndLoad();
  // }

  onDistrictChange() {
    this.resetAndLoad();
  }

  onClosureChange() {
    // If Closure Open or Closure Closed is picked, reset SLA status pill to 'all' so they don't conflict
    if (this.selectedClosure !== 'all') {
      this.selectedStatus = 'all';
    }
    this.resetAndLoad();
  }



  buildApiParams(skipPagination: boolean = false): any {
    const params: any = {
      ticket_scope: this.selectedScope,
      payment_type: this.selectedPayment,
      status_bucket: this.selectedStatus,
      sort: this.selectedSort,
    };

    // Identity scoping (pass r_id when available)
    if (this.username) {
      params.r_id = this.username;
    }

    // Pass d_id ONLY when a specific district is selected from the dropdown
    if (this.selectedDistrict && this.selectedDistrict !== 'all') {
      params.d_id = this.selectedDistrict;
    }

    // Date / Month filtering
    if (this.dateFilterMode === 'range') {
      if (this.fromDate) params.from_date = this.fromDate;
      if (this.toDate) params.to_date = this.toDate;
    } else if (this.dateFilterMode === 'month' && this.selectedMonth) {
      params.month = this.selectedMonth;
      params.year = this.selectedYear;
    }

    // Search
    const keyword = (this.searchTerm || '').trim();
    if (keyword) {
      params.search = /^\d+$/.test(keyword) ? 'CWT' + keyword : keyword;
    }

    // Pagination vs Full Fetch (for Excel/CSV Export)
    if (skipPagination) {
      params.all = 1;
    } else {
      params.page = this.currentPage;
    }

    return params;
  }



  async loadStatusCounts() {
    const loader = await this.loadingCtrl.create({
      message: 'Updating counts...',
      spinner: 'crescent',
      backdropDismiss: false,
    });
    await loader.present();

    const requests: any = {};

    this.statusOptions.forEach((st) => {
      const params = this.buildApiParams(false);
      params.status_bucket = st.value;
      params.page = 1;
      requests[st.value] = this.api.get_cw_tickets_inbox_data(params);
    });

    forkJoin(requests)
      .pipe(
        finalize(() => {
          loader.dismiss();
        })
      )
      .subscribe({
        next: (results: any) => {
          this.statusOptions.forEach((st) => {
            const res = results[st.value];
            if (res && typeof res.total_count === 'number') {
              st.count = res.total_count;
            } else {
              const rows = Array.isArray(res)
                ? res
                : Array.isArray(res?.data)
                  ? res.data
                  : [];
              st.count = rows.length;
            }
          });
        },
        error: (err) => {
          console.error('Failed to load status counts:', err);
        },
      });
  }


  doRefresh(event: any) {
    this.resetAndLoad();
    setTimeout(() => event.target.complete(), 500);
  }



  isDistrictSelected(districtId: any): boolean {
    return String(this.selectedDistrict) === String(districtId);
  }
  onSearchInput(ev: any) {
    this.searchTerm = ev?.detail?.value || '';
    this.resetAndLoad();
  }

  clearDateFilters() {
    this.fromDate = '';
    this.toDate = '';
    this.selectedMonth = '';
    this.resetAndLoad();
  }

  get activeDateFilterCount(): number {
    let count = 0;
    if (this.dateFilterMode === 'range' && (this.fromDate || this.toDate)) count++;
    if (this.dateFilterMode === 'month' && this.selectedMonth) count++;
    return count;
  }

  // --- Navigation ---
  openTicket(ticket: any) {
    const targetRoute =
      this.role === '1' || this.role === 'ven' || this.role === 'ven_master'
        ? 'ticket-system/ticket-resolver-action'
        : 'ticket-system/ticket-raiser-action';

    this.router.navigateByUrl(targetRoute, {
      state: { ticket_id: ticket['t_id'] },
    });
  }

  // --- Image Preview & Download ---
  hasAnyImage(ticket: any): boolean {
    return !!(ticket?.image || ticket?.image_before || ticket?.image_after);
  }

  openImagePreview(ticket: any) {
    this.previewTicketId = ticket.t_id;
    this.previewImageSrc =
      ticket.image || ticket.image_before || ticket.image_after || '';
  }

  downloadPreviewImage() {
    if (!this.previewImageSrc) return;
    const a = document.createElement('a');
    a.href = this.previewImageSrc;
    a.download = `${this.previewTicketId}_photo.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }


  private mapExportRows(rows: any[]) {
    const fallbackDistrict =
      this.selectedDistrict && this.selectedDistrict !== 'all'
        ? this.selectedDistrictLabel
        : '';

    return rows.map((t, idx) => {
      const threads = Array.isArray(t.threads) ? t.threads : [];
      const closedThread = threads.find((th: any) => Number(th.status) === 100);
      const lastThread = threads.length ? threads[threads.length - 1] : null;

      return {
        'S.No': idx + 1,
        'Ticket ID': t.t_id || '',
        'District': t.district || '',
        'Taluk': t.taluk || '',
        'Station Code': t.station_code || '',
        'Category': t.difficulty || '',
        'Issue Description': (t.issue || '').trim(),
        'Raiser Name': this.getTicketOwnerDisplay(t),
        'Raiser Phone': t.ticket_owner_number || '',
        'Resolver': (!t.resolver || t.resolver.includes('unassigned'))
          ? 'Unassigned'
          : this.getResolverDisplay(t),
        'Payment Involved': String(t.payment_involved) === '1' ? 'Yes' : 'No',
        'Current Event': t.tickets_event || '',
        'SLA Status': this.getLifecycleLabel(t),
        'Raised Timestamp': t.timestamp || '',
        'Closed Date': closedThread
          ? `${closedThread.date} ${closedThread.time || ''}`.trim()
          : 'Open',
        'Latest Activity': lastThread ? lastThread.text : '',
      };
    });
  }


  isClosed(ticket: any): boolean {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const last = threads.length ? threads[threads.length - 1] : null;
    return Number(last?.status) === 100 || Number(ticket?.ticket_status) === 100;
  }

  getElapsedHours(ticket: any): number {
    if (!ticket?.timestamp) return 0;
    const raised = new Date(String(ticket.timestamp).replace(' ', 'T')).getTime();
    if (isNaN(raised)) return 0;
    return Math.max(0, Math.floor((Date.now() - raised) / (1000 * 60 * 60)));
  }

  getAgeClass(ticket: any): string {
    if (this.isClosed(ticket)) return 'st-closed';
    const hrs = this.getElapsedHours(ticket);
    if (hrs >= 72) return 'st-expired';
    if (hrs >= 24) return 'st-pending';
    return 'st-new';
  }

  getLifecycleLabel(ticket: any): string {
    if (this.isClosed(ticket)) return 'Closed';
    const hrs = this.getElapsedHours(ticket);
    if (hrs >= 72) return 'Expired';
    if (hrs >= 24) return 'Pending';
    return 'New';
  }

  loadDistricts() {
    this.api.get_master_districts().subscribe({
      next: (res: any) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        // Sort alphabetically by district_name for easier selection
        this.districtsList = list.sort((a: any, b: any) =>
          (a.district_name || '').localeCompare(b.district_name || '')
        );
      },
      error: (err: any) => {
        console.error('District list fetch error:', err);
        this.districtsList = [];
      },
    });
  }

  get selectedDistrictLabel(): string {
    if (!this.selectedDistrict || this.selectedDistrict === 'all') {
      return 'All Districts';
    }
    const found = this.districtsList.find(
      (d) => String(d.district_id) === String(this.selectedDistrict)
    );
    return found ? found.district_name : 'All Districts';
  }

  get filteredDistrictsList(): any[] {
    const q = (this.districtSearchTerm || '').trim().toLowerCase();
    if (!q) return this.districtsList;
    return this.districtsList.filter(
      (d) =>
        (d.district_name || '').toLowerCase().includes(q) ||
        (d.district_code || '').toLowerCase().includes(q)
    );
  }

  openDistrictPicker() {
    this.districtSearchTerm = '';
    this.showDistrictModal = true;
  }

  selectDistrict(districtId: string) {
    this.selectedDistrict = String(districtId);
    this.showDistrictModal = false;
    this.onDistrictChange();
  }

  ionViewWillLeave() {
    if (this.activeLoadSub) {
      this.activeLoadSub.unsubscribe();
    }
  }

  onFromDateChange() {
    // If user picks a From Date after the existing To Date, automatically align To Date
    if (this.fromDate && this.toDate && this.fromDate > this.toDate) {
      this.toDate = this.fromDate;
    }
  }

  onToDateChange() {
    // If user picks a To Date earlier than From Date, automatically align From Date
    if (this.fromDate && this.toDate && this.toDate < this.fromDate) {
      this.fromDate = this.toDate;
    }
  }





  // async downloadReport(format: 'xlsx' | 'csv' | 'pdf') {
  //   if (this.content) {
  //     this.content.scrollToTop(300);
  //   }
  //   this.exporting = true;
  //   const allRows: any[] = [];
  //   let page = 1;
  //   let totalExpected = 0;

  //   try {
  //     while (page <= 50) {
  //       const params = this.buildApiParams(false);
  //       params.page = page;

  //       const res: any = await this.api
  //         .get_cw_tickets_inbox_data(params)
  //         .toPromise();

  //       const rows = Array.isArray(res)
  //         ? res
  //         : Array.isArray(res?.data)
  //           ? res.data
  //           : [];

  //       if (res && typeof res.total_count === 'number') {
  //         totalExpected = res.total_count;
  //       }

  //       if (rows.length === 0) break;
  //       if (allRows.length > 0 && rows[0]?.t_id === allRows[0]?.t_id) break;

  //       allRows.push(...rows);

  //       if (totalExpected > 0 && allRows.length >= totalExpected) break;
  //       page++;
  //     }

  //     if (allRows.length === 0) {
  //       alert('No tickets found for the selected filters.');
  //       return;
  //     }

  //     if (format === 'xlsx') {
  //       await this.generateExcel(allRows);
  //     } else if (format === 'csv') {
  //       await this.generateCsv(allRows);
  //     } else {
  //       await this.generatePdf(allRows);
  //     }
  //   } catch (err) {
  //     console.error('Export failed:', err);
  //     alert('Unable to download report. Please try again.');
  //   } finally {
  //     this.exporting = false;
  //   }
  // }


  private async generatePdf(rawRows: any[]) {
    const mapped = this.mapExportRows(rawRows);
    const headers = Object.keys(mapped[0]);
    const body = mapped.map((row: any) => headers.map((h) => String(row[h] ?? '')));

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'pt',
      format: 'a4',
    });

    // Report Header
    doc.setFontSize(13);


    const districtPrefix =
      this.selectedDistrict && this.selectedDistrict !== 'all'
        ? `${this.selectedDistrictLabel} - `
        : '';

    doc.text(
      `TN-SMART Tickets Report (${districtPrefix + this.selectedScope.toUpperCase()})`,
      28,
      28
    );
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Generated: ${moment().format('DD MMM YYYY, HH:mm')}  |  Total Records: ${mapped.length}`,
      28,
      42
    );

    autoTable(doc, {
      head: [headers],
      body: body,
      startY: 52,
      margin: { left: 20, right: 20 },
      styles: {
        fontSize: 6.5,
        cellPadding: 3,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [26, 54, 93],
        textColor: 255,
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
    });

    const fileName = this.buildReportFileName('pdf');
    const mimeType = 'application/pdf';

    if (Capacitor.isNativePlatform()) {
      // Extract pure Base64 string from jsPDF data URI
      const dataUri = doc.output('datauristring');
      const base64Data = dataUri.split(',')[1];
      await this.saveAndShareNativeFile(fileName, base64Data, mimeType);
    } else {
      const pdfBlob = doc.output('blob');
      this.triggerBlobDownload(pdfBlob, fileName);
    }
  }
  private async generateExcel(rawRows: any[]) {
    const mapped = this.mapExportRows(rawRows);
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(mapped);
    const wb: XLSX.WorkBook = {
      Sheets: { 'Tickets Report': ws },
      SheetNames: ['Tickets Report'],
    };

    const fileName = this.buildReportFileName('xlsx');
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    if (Capacitor.isNativePlatform()) {
      const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      await this.saveAndShareNativeFile(fileName, base64Data, mimeType);
    } else {
      const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbOut], { type: mimeType });
      this.triggerBlobDownload(blob, fileName);
    }
  }

  private async generateCsv(rawRows: any[]) {
    const mapped = this.mapExportRows(rawRows);
    const headers = Object.keys(mapped[0]);
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...mapped.map((row: any) => headers.map((h) => escape(row[h])).join(',')),
    ];
    const csvContent = '\uFEFF' + csvLines.join('\n');
    const fileName = this.buildReportFileName('csv');
    const mimeType = 'text/csv';

    if (Capacitor.isNativePlatform()) {
      const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
      await this.saveAndShareNativeFile(fileName, base64Data, mimeType);
    } else {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      this.triggerBlobDownload(blob, fileName);
    }
  }

  private async saveAndShareNativeFile(
    fileName: string,
    base64Data: string,
    mimeType: string
  ) {
    const platform = Capacitor.getPlatform();

    if (platform === 'android') {
      // Directory.Documents works on Android 7 through Android 15 without storage permission errors
      const saved = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });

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
      const saved = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });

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

  private buildReportFileName(ext: 'xlsx' | 'csv' | 'pdf'): string {
    const hasDistrict =
      this.selectedDistrict && this.selectedDistrict !== 'all';

    // Clean district name so spaces/slashes don't break Android/iOS file paths
    const districtPrefix = hasDistrict
      ? `${this.selectedDistrictLabel.trim().replace(/[^a-zA-Z0-9]+/g, '_')}_`
      : '';

    return `${districtPrefix}TNSMART_${this.selectedScope}_${moment().format('YYYY-MM-DD')}.${ext}`;
  }
  // openExportOptions() {
  //   if (this.exporting) return;
  //   this.showExportModal = true;
  // }

  // selectExportFormat(format: 'xlsx' | 'pdf') {
  //   this.showExportModal = false;
  //   this.downloadReport(format);
  // }

  onStatusChipClick(statusVal: string) {
    this.selectedStatus = statusVal;
    // Always cancel any running tab request and load the newly clicked tab
    this.resetAndLoad(false);
  }

  resetAndLoad(reloadCounts: boolean = true) {
    // 1. Cancel the previous tab's in-flight HTTP request immediately
    if (this.activeLoadSub) {
      this.activeLoadSub.unsubscribe();
    }

    if (this.content) {
      this.content.scrollToTop(300);
    }
    this.tickets = [];
    this.currentPage = 1;
    this.noMoreData = false;
    this.loading = true;

    const requestedBucket = this.selectedStatus;

    if (!reloadCounts) {
      this.loadTickets(null);
      return;
    }

    const requests: any = {};
    this.statusOptions.forEach((st) => {
      const params = this.buildApiParams(false);
      params.status_bucket = st.value;
      params.page = 1;
      requests[st.value] = this.api.get_cw_tickets_inbox_data(params);
    });

    this.activeLoadSub = forkJoin(requests).subscribe({
      next: (results: any) => {
        if (this.selectedStatus !== requestedBucket) return;

        this.statusOptions.forEach((st) => {
          const res = results[st.value];
          if (res && typeof res.total_count === 'number') {
            st.count = res.total_count;
          } else {
            const list = Array.isArray(res)
              ? res
              : Array.isArray(res?.data)
                ? res.data
                : [];
            st.count = list.length;
          }
        });

        const activeRes = results[requestedBucket];
        const rows = Array.isArray(activeRes)
          ? activeRes
          : Array.isArray(activeRes?.data)
            ? activeRes.data
            : [];

        if (activeRes && typeof activeRes.total_count === 'number') {
          this.totalCount = activeRes.total_count;
        }

        this.tickets = rows;
        this.currentPage = 2;
        if (
          rows.length === 0 ||
          (this.totalCount > 0 && this.tickets.length >= this.totalCount)
        ) {
          this.noMoreData = true;
        }

        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load inbox data:', err);
        this.loading = false;
      },
    });
  }

  loadTickets(event: any) {
    // Block infinite scroll from firing while a tab switch is loading
    if (this.noMoreData || (this.loading && event)) {
      if (event) event.target.complete();
      return;
    }

    if (!event && this.activeLoadSub) {
      this.activeLoadSub.unsubscribe();
    }

    const requestedBucket = this.selectedStatus;
    const params = this.buildApiParams(false);

    const sub = this.api.get_cw_tickets_inbox_data(params).subscribe({
      next: (res: any) => {
        // Ignore stale response if user clicked another tab while this was loading
        if (this.selectedStatus !== requestedBucket) {
          if (event) event.target.complete();
          return;
        }

        const rows = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : [];
        if (res && typeof res.total_count === 'number') {
          this.totalCount = res.total_count;
        }

        if (rows.length === 0) {
          this.noMoreData = true;
          this.loading = false;
          if (event) event.target.complete();
          return;
        }

        this.tickets = this.tickets.concat(rows);
        this.currentPage++;
        this.loading = false;

        if (this.totalCount > 0 && this.tickets.length >= this.totalCount) {
          this.noMoreData = true;
        }
        if (event) event.target.complete();
      },
      error: () => {
        this.loading = false;
        if (event) event.target.complete();
      },
    });

    if (!event) {
      this.activeLoadSub = sub;
    }
  }

  // ngOnDestroy() {
  //   if (this.activeLoadSub) {
  //     this.activeLoadSub.unsubscribe();
  //   }
  // }



  getTicketOwnerDisplay(ticket: any): string {
    return (
      ticket?.ticket_owner_name ||
      ticket?.raiser_name ||
      ticket?.ticket_owner ||
      '-'
    );
  }

  getResolverDisplay(ticket: any): string {
    return (
      ticket?.resolver_name ||
      ticket?.resolver ||
      ticket?.resolver_tag ||
      '-'
    );
  }


  openExportOptions() {
    if (this.loading) {
      this.showToast('Please wait until tickets finish loading before exporting.', 'warning');
      return;
    }
    if (this.exporting) return;
    this.showExportModal = true;
  }

  selectExportFormat(format: 'xlsx' | 'pdf') {
    this.showExportModal = false;
    this.downloadReport(format);
  }







  private fetchExportPage(params: any): Promise<any> {
    return new Promise((resolve, reject) => {
      this.activeExportSub = this.api
        .get_cw_tickets_inbox_data(params)
        .subscribe({
          next: (res) => resolve(res),
          error: (err) => reject(err),
        });
    });
  }

  private fetchExportPageWithTimeout(params: any, ms: number): Promise<any> {
    return new Promise((resolve, reject) => {
      this.activeExportSub = this.api
        .get_cw_tickets_inbox_data(params)
        .pipe(timeout(ms))
        .subscribe({
          next: (res) => resolve(res),
          error: (err) => reject(err),
        });
    });
  }

  ngOnDestroy() {


    if (this.activeLoadSub) this.activeLoadSub.unsubscribe();
    if (this.activeExportSub) this.activeExportSub.unsubscribe();
    this.stopExportTimer();

    if (this.activeLoadSub) {
      this.activeLoadSub.unsubscribe();
    }
    if (this.activeExportSub) {
      this.activeExportSub.unsubscribe();
    }
    if (this.exportTimeoutHandle) {
      clearTimeout(this.exportTimeoutHandle);
    }
  }

  private startExportTimer() {
    this.stopExportTimer();
    this.exportStartTime = Date.now();
    this.exportElapsedText = '00:00';
    this.exportTimerInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - this.exportStartTime) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      this.exportElapsedText = `${mm}:${ss}`;
    }, 1000);
  }

  private stopExportTimer() {
    if (this.exportTimerInterval) {
      clearInterval(this.exportTimerInterval);
      this.exportTimerInterval = null;
    }
  }



  private async showToast(
    message: string,
    color: string = 'dark',
    position: 'top' | 'bottom' = 'top',
    customClass: string = 'export-status-toast'
  ) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 4500,
      position,
      color,
      cssClass: customClass,
    });
    await toast.present();
  }

  cancelExport() {
    this.exportCancelled = true;
    this.exporting = false;
    this.exportFailed = false;
    this.exportProgress = 0;
    this.exportStatusText = '';
    if (this.activeExportSub) {
      this.activeExportSub.unsubscribe();
      this.activeExportSub = undefined;
    }
    this.showToast(
      'Download stopped',
      'light',
      'top',
      'toast-stopped-black'
    );
  }

  async downloadReport(format: 'xlsx' | 'csv' | 'pdf') {
    if (this.loading) {

      this.showToast('Please wait until data finishes loading.', 'warning');
      return;
    }
    if (this.exporting) return;

    if (this.content) {
      this.content.scrollToTop(300);
    }

    this.exportCancelled = false;
    this.exportFailed = false;
    this.exporting = true;
    this.exportProgress = 1;
    this.exportStatusText = `Downloading ${format.toUpperCase()}...`;

    const allRows: any[] = [];
    let page = 1;
    let totalExpected = this.totalCount || 0;

    try {
      while (page <= 50 && !this.exportCancelled) {
        const params = this.buildApiParams(false);
        params.page = page;

        const res: any = await this.fetchExportPage(params);
        if (this.exportCancelled) return;

        const rows = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : [];

        if (res && typeof res.total_count === 'number' && res.total_count > 0) {
          totalExpected = res.total_count;
        }

        if (rows.length === 0) break;
        if (allRows.length > 0 && rows[0]?.t_id === allRows[0]?.t_id) break;

        allRows.push(...rows);

        // Real percentage (capped at 90% until file generation starts)
        if (totalExpected > 0) {
          this.exportProgress = Math.min(90, Math.max(1, Math.round((allRows.length / totalExpected) * 90)));
        } else {
          this.exportProgress = Math.min(90, this.exportProgress + 10);
        }

        if (totalExpected > 0 && allRows.length >= totalExpected) break;
        page++;
      }

      if (this.exportCancelled) return;

      if (allRows.length === 0) {
        this.exporting = false;
        this.exportProgress = 0;
        this.showToast('No tickets found for the selected filters.', 'warning');
        return;
      }

      this.exportProgress = 95;
      this.exportStatusText = `Generating ${format.toUpperCase()}...`;

      // await this.showToast(
      //   `${format.toUpperCase()} report ready (${allRows.length} records) — opening file...`,
      //   'success',
      //   'top'
      // );

      await this.showToast(
        'Download completed successfully',
        'success',
        'top',
        'toast-success-white'
      );

      if (format === 'xlsx') {
        await this.generateExcel(allRows);
      } else if (format === 'csv') {
        await this.generateCsv(allRows);
      } else {
        await this.generatePdf(allRows);
      }

      this.exportProgress = 100;
    } catch (err: any) {
      if (this.exportCancelled) return;
      console.error('Export failed:', err);
      this.exportFailed = true;

      const reason =
        err?.status === 0
          ? 'Network error. Check your internet connection.'
          : err?.message || 'Unable to download report. Please try again.';

      this.exportStatusText = `Failed: ${reason}`;
      await this.showToast(reason, 'danger', 'top');

      setTimeout(() => {
        this.exporting = false;
        this.exportFailed = false;
        this.exportProgress = 0;
        this.exportStatusText = '';
      }, 4000);
      return;
    } finally {
      if (!this.exportCancelled && !this.exportFailed) {
        this.exporting = false;
        this.exportProgress = 0;
        this.exportStatusText = '';
      }
      this.activeExportSub = undefined;
    }
  }
}