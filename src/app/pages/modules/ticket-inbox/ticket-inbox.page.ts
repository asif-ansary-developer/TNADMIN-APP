import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from 'src/app/providers/api.service';
import * as moment from 'moment';
import * as XLSX from 'xlsx';
import { IonContent } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';

import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FileOpener } from '@capacitor-community/file-opener';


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

  todayDate: string = moment().format('YYYY-MM-DD');
  showDistrictModal: boolean = false;
  districtSearchTerm: string = '';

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
  statusOptions = [
    { label: 'All', value: 'all' },
    { label: 'New', value: 'new_24h' },
    { label: 'Pending', value: 'pending_3d' },
    { label: 'Expired', value: 'expired_3d' },
    { label: 'Closed', value: 'closed' },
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

  constructor(private api: ApiService, private router: Router) {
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
      this.scopeOptions = [
        { label: 'All Tickets', value: 'all' },
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Assigned Tickets', value: 'assigned_tickets' },
        { label: 'Unassigned Tickets', value: 'unassigned_tickets' },
        { label: 'Closure Tickets', value: 'district_tickets' },
      ];
      this.selectedScope = 'all';
    } else if (this.role === 'ven' || this.role === 'ven_master') {
      this.scopeOptions = [
        { label: 'Assigned Tickets', value: 'assigned_tickets' },
        { label: 'Payment Involved', value: 'vendor_payment_tickets' },
        { label: 'Related Tickets', value: 'related_tickets' },
      ];
      this.selectedScope = 'assigned_tickets';
    } else if (this.role === '96') {
      this.scopeOptions = [
        { label: 'District Tickets', value: 'district_tickets' },
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Related Tickets', value: 'related_tickets' },
      ];
      this.selectedScope = 'district_tickets';
    } else {
      this.scopeOptions = [
        { label: 'Raised Tickets', value: 'raised_tickets' },
        { label: 'Related Tickets', value: 'related_tickets' },
      ];
      this.selectedScope = 'raised_tickets';
    }
  }

  onDistrictChange() {
    if (this.selectedDistrict !== 'all') {
      this.selectedScope = 'district_tickets';
    } else if (this.selectedScope === 'district_tickets') {
      this.selectedScope = this.role === '1' ? 'all' : 'raised_tickets';
    }
    this.resetAndLoad();
  }

  onClosureChange() {
    // If Closure Open or Closure Closed is picked, reset SLA status pill to 'all' so they don't conflict
    if (this.selectedClosure !== 'all') {
      this.selectedStatus = 'all';
    }
    this.resetAndLoad();
  }

  onStatusChipClick(statusVal: string) {
    this.selectedStatus = statusVal;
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

  resetAndLoad() {

    if (this.content) {
      this.content.scrollToTop(300);
    }
    this.tickets = [];
    this.currentPage = 1;
    this.noMoreData = false;
    this.loading = true;
    this.loadTickets(null);
  }

  doRefresh(event: any) {
    this.resetAndLoad();
    setTimeout(() => event.target.complete(), 500);
  }

  loadTickets(event: any) {
    if (this.noMoreData) {
      if (event) event.target.complete();
      return;
    }

    const params = this.buildApiParams(false);
    this.api.get_cw_tickets_inbox_data(params).subscribe({
      next: (res: any) => {
        const rows = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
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
    });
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
        'Raiser Name': t.raiser_name || t.ticket_owner || '',
        'Raiser Phone': t.ticket_owner_number || '',
        'Resolver': t.resolver || 'Unassigned',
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

  // async downloadReport(format: 'xlsx' | 'csv') {
  //   if (this.content) {
  //     this.content.scrollToTop(300);
  //   }
  //   this.exporting = true;
  //   const allRows: any[] = [];
  //   let page = 1;
  //   let totalExpected = 0;

  //   try {
  //     while (page <= 50) { // Safety cap so it can never hang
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

  //       console.log(`Export page ${page}: fetched ${rows.length} rows (total expected: ${totalExpected})`);

  //       if (rows.length === 0) {
  //         break;
  //       }

  //       // Prevent duplicate loop if backend returns the same page again
  //       if (allRows.length > 0 && rows[0]?.t_id === allRows[0]?.t_id) {
  //         break;
  //       }

  //       allRows.push(...rows);

  //       if (totalExpected > 0 && allRows.length >= totalExpected) {
  //         break;
  //       }

  //       page++;
  //     }

  //     if (allRows.length === 0) {
  //       alert('No tickets found for the selected filters.');
  //       return;
  //     }

  //     if (format === 'xlsx') {
  //       this.generateExcel(allRows);
  //     } else {
  //       this.generateCsv(allRows);
  //     }
  //   } catch (err) {
  //     console.error('Export failed:', err);
  //     alert('Unable to download report. Please try again.');
  //   } finally {
  //     this.exporting = false;
  //   }
  // }

  // private generateExcel(rawRows: any[]) {
  //   const mapped = this.mapExportRows(rawRows);
  //   const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(mapped);
  //   const wb: XLSX.WorkBook = {
  //     Sheets: { 'Tickets Report': ws },
  //     SheetNames: ['Tickets Report'],
  //   };

  //   const fileName = `TNSMART_${this.selectedScope}_${moment().format('YYYY-MM-DD')}.xlsx`;
  //   const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  //   const blob = new Blob([wbOut], {
  //     type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  //   });

  //   this.triggerBlobDownload(blob, fileName);
  // }

  // private generateCsv(rawRows: any[]) {
  //   const mapped = this.mapExportRows(rawRows);
  //   const headers = Object.keys(mapped[0]);
  //   const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  //   const csvLines = [
  //     headers.join(','),
  //     ...mapped.map((row: any) => headers.map((h) => escape(row[h])).join(',')),
  //   ];

  //   const fileName = `TNSMART_${this.selectedScope}_${moment().format('YYYY-MM-DD')}.csv`;
  //   const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
  //     type: 'text/csv;charset=utf-8;',
  //   });

  //   this.triggerBlobDownload(blob, fileName);
  // }

  // private triggerBlobDownload(blob: Blob, fileName: string) {
  //   console.log('Triggering file save:', fileName, 'Size:', blob.size);
  //   const url = window.URL.createObjectURL(blob);
  //   const a = document.createElement('a');
  //   a.href = url;
  //   a.download = fileName;
  //   a.target = '_blank';
  //   document.body.appendChild(a);
  //   a.click();

  //   setTimeout(() => {
  //     document.body.removeChild(a);
  //     window.URL.revokeObjectURL(url);
  //   }, 2000);
  // }


  // --- UI Display Helpers ---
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





  async downloadReport(format: 'xlsx' | 'csv') {
    if (this.content) {
      this.content.scrollToTop(300);
    }
    this.exporting = true;
    const allRows: any[] = [];
    let page = 1;
    let totalExpected = 0;

    try {
      while (page <= 50) {
        const params = this.buildApiParams(false);
        params.page = page;

        const res: any = await this.api
          .get_cw_tickets_inbox_data(params)
          .toPromise();

        const rows = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : [];

        if (res && typeof res.total_count === 'number') {
          totalExpected = res.total_count;
        }

        if (rows.length === 0) break;
        if (allRows.length > 0 && rows[0]?.t_id === allRows[0]?.t_id) break;

        allRows.push(...rows);

        if (totalExpected > 0 && allRows.length >= totalExpected) break;
        page++;
      }

      if (allRows.length === 0) {
        alert('No tickets found for the selected filters.');
        return;
      }

      if (format === 'xlsx') {
        await this.generateExcel(allRows);
      } else {
        await this.generateCsv(allRows);
      }
    } catch (err: any) {
      console.error('Export failed:', err);
      alert('Export error: ' + (err?.message || JSON.stringify(err)));
    } finally {
      this.exporting = false;
    }
  }

  private async generateExcel(rawRows: any[]) {
    const mapped = this.mapExportRows(rawRows);
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(mapped);
    const wb: XLSX.WorkBook = {
      Sheets: { 'Tickets Report': ws },
      SheetNames: ['Tickets Report'],
    };

    const fileName = `TNSMART_${this.selectedScope}_${moment().format('YYYY-MM-DD')}.xlsx`;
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
    const fileName = `TNSMART_${this.selectedScope}_${moment().format('YYYY-MM-DD')}.csv`;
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

}