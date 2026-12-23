import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { ActionSheetController, ModalController, NavController } from '@ionic/angular';
import { catchError, forkJoin, of, Subscription } from 'rxjs';
import { ApiService } from 'src/app/providers/api.service';
var _router;
import * as moment from 'moment';
import { RefreshHelperService } from 'src/app/helper/refresh-helper.service';
import { DistrictSelectorPage } from '../district-selector/district-selector.page';
@Component({
  selector: 'app-view-status-vendor',
  templateUrl: './view-status-vendor.page.html',
  styleUrls: ['./view-status-vendor.page.scss'],
})
export class ViewStatusVendorPage implements OnInit {
  lang;
  vendor_id;
  tab = 'raised_tickets';
  no_more_data = [];
  current_page = [1, 1];
  loading_tickets = true;
  loading_other_tickets = true;
  previousUrl;
  reload = true;
  _moment;
  refreshSubscription;



  raisedSearchTerm: string = '';
  raisedSearchRequestId: number = 0;
  raisedSearchSub: Subscription;

  assignedSearchTerm: string = '';
  assignedSearchRequestId: number = 0;
  assignedSearchSub: Subscription;

  modalState: boolean = false;
  filterModalOpen: boolean = false;
  prefetching_pages: boolean = false;
  selectedDistrictFilter: string = 'all';
  selectedTalukFilter: string = 'all';
  selectedIssueTypeFilter: string = 'all';
  selectedFromDate: string | null = null;
  selectedToDate: string | null = null;
  sortOrder: 'newest' | 'oldest' | 'id_desc' | 'id_asc' = 'newest';

  optionSelectorOpen: boolean = false;
  optionSelectorType: 'taluk' | 'difficulty' = 'taluk';
  optionSelectorTitle: string = '';
  optionSelectorSearch: string = '';
  optionDisplayLimit: number = 15;
  optionPopoverEvent: any = null;

  public escalated_tickets: any[] = [];
  loading_escalated_tickets: boolean = true;
  current_page_esc: number = 1;
  no_more_esc: boolean = false;
  isFetchingEsc: boolean = false;
  escalatedSearchTerm: string = '';

  constructor(
    private router: Router,
    private nav: NavController,
    private http: HttpClient,
    private api: ApiService,
    private cdr: ChangeDetectorRef,
    private actRoute: ActivatedRoute,
    private refreshHelper: RefreshHelperService,
    private modalCtrl: ModalController,
    private actionSheetCtrl: ActionSheetController
  ) {
    this.lang = localStorage.getItem('language');
    this.vendor_id = localStorage.getItem('username');
    this._moment = moment;
  }

  // 0-raised
  // 1-assigned
  // 2-yet to be addressed
  // 3-being addressed
  // 4-being addressed

  public tickets: any = [];
  public other_tickets: any = [];


  ngOnInit() {
    this.actRoute.queryParams.subscribe((params) => {
      this.tab = params['tab'];
    });

    _router = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        if (
          this.previousUrl == '/ticket-system/ticket-resolver-action' ||
          this.previousUrl == '/ticket-system/ticket-raiser-action'
        ) {
          this.reload = false;
        }
        this.previousUrl = event.url;
        console.log(event);
      }
    });

    // this.refreshSubscription = this.refreshHelper
    //   .refresh()
    //   .subscribe((needRefresh) => {
    //     if (needRefresh) {
    //       this.displayDiscrete();
    //       this.refreshHelper.needPageRefresh.next(false);
    //     }
    //   });
  }
  closeModal() {
    this.router.navigateByUrl('/ticket-system');
  }

  openTicketAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-raiser-action', {
      state: { ticket_id: ticketId },
    });
  }

  openOhterTicketAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-resolver-action', {
      state: {
        ticket_id: ticketId,
        p_role: 'resolver',
      },
    });
  }

  // ionViewDidEnter() {
  //   if (this.reload) this.display();
  // }

  ionViewWillEnter() {
    this.display();
  }

  // getTickets(event) {
  //   if (this.no_more_data[0]) {
  //     this.clearEvent(event);
  //     return;
  //   }

  //   let params = {
  //     v_id: this.vendor_id,
  //     page: this.current_page[0],
  //   };

  //   this.api.get_cw_tickets_by_raiser_id(params).subscribe((data: any) => {
  //     if (data.length === 0 && !this.loading_tickets) {
  //       this.no_more_data[0] = true;
  //       this.clearEvent(event);
  //       return;
  //     }
  //     this.tickets = this.tickets.concat(data);
  //     this.loading_tickets = false;
  //     console.log('tickets are..', this.tickets);
  //     this.current_page[0]++;
  //     this.clearEvent(event);
  //   });
  // }

  // getOtherTickets(event) {
  //   if (this.no_more_data[1]) {
  //     this.clearEvent(event);
  //     return;
  //   }
  //   let params = {
  //     v_id: this.vendor_id,
  //     // role: 'vendor',
  //     role: this.vendor_id,
  //     page: this.current_page[1],
  //   };

  //   console.log(params);
  //   this.api.get_cw_tickets_by_resolver_role(params).subscribe((data: any) => {
  //     if (data.length === 0 && !this.loading_other_tickets) {
  //       this.no_more_data[1] = true;
  //       this.clearEvent(event);
  //       return;
  //     }
  //     this.other_tickets = this.other_tickets.concat(data);
  //     this.loading_other_tickets = false;
  //     console.log('other tickets are..', this.other_tickets);
  //     this.current_page[1]++;
  //     this.clearEvent(event);
  //   });
  // }


  getTickets(event: any) {
    if (this.no_more_data[0]) {
      this.clearEvent(event);
      return;
    }

    if (this.current_page[0] === 1) {
      this.loading_tickets = true;
    }

    if (this.raisedSearchSub) {
      this.raisedSearchSub.unsubscribe();
    }

    const requestId = this.raisedSearchRequestId;
    const params: any = {
      v_id: this.vendor_id,
      page: this.current_page[0],
    };

    const keyword = this.formatSearchParam(this.raisedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.raisedSearchSub = this.api.get_cw_tickets_by_raiser_id(params).subscribe({
      next: (data: any) => {
        if (requestId !== this.raisedSearchRequestId) {
          this.clearEvent(event);
          return;
        }

        if (!Array.isArray(data) || data.length === 0) {
          this.no_more_data[0] = true;
          this.current_page[0] = 0;
          this.loading_tickets = false;
          this.clearEvent(event);
          return;
        }

        this.tickets = this.tickets.concat(data);
        this.loading_tickets = false;
        this.current_page[0]++;
        if (this.current_page[0] === 2 && keyword && !this.no_more_data[0]) {
          this.prefetchRemainingPagesInBackground();
        }
        this.clearEvent(event);
      },
      error: (err) => {
        if (requestId === this.raisedSearchRequestId) {
          this.loading_tickets = false;
        }
        console.error('Raised tickets fetch error:', err);
        this.clearEvent(event);
      },
    });
  }

  getOtherTickets(event: any) {
    if (this.no_more_data[1]) {
      this.clearEvent(event);
      return;
    }

    if (this.current_page[1] === 1) {
      this.loading_other_tickets = true;
    }

    if (this.assignedSearchSub) {
      this.assignedSearchSub.unsubscribe();
    }

    const requestId = this.assignedSearchRequestId;
    const params: any = {
      v_id: this.vendor_id,
      role: this.vendor_id,
      page: this.current_page[1],
    };

    const keyword = this.formatSearchParam(this.assignedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.assignedSearchSub = this.api.get_cw_tickets_by_resolver_role(params).subscribe({
      next: (data: any) => {
        if (requestId !== this.assignedSearchRequestId) {
          this.clearEvent(event);
          return;
        }

        if (!Array.isArray(data) || data.length === 0) {
          this.no_more_data[1] = true;
          this.current_page[1] = 0;
          this.loading_other_tickets = false;
          this.clearEvent(event);
          return;
        }

        this.other_tickets = this.other_tickets.concat(data);
        this.loading_other_tickets = false;
        this.current_page[1]++;

        if (this.current_page[1] === 2 && keyword && !this.no_more_data[1]) {
          this.prefetchRemainingPagesInBackground();
        }
        this.clearEvent(event);
      },
      error: (err) => {
        if (requestId === this.assignedSearchRequestId) {
          this.loading_other_tickets = false;
        }
        console.error('Assigned tickets fetch error:', err);
        this.clearEvent(event);
      },
    });
  }

  display() {
    this.loading_tickets = true;
    this.loading_other_tickets = true;
    this.loading_escalated_tickets = true;
    this.other_tickets = [];
    this.tickets = [];
    this.escalated_tickets = [];
    this.no_more_data = [false, false];
    this.current_page = [1, 1];
    this.current_page_esc = 1;
    this.no_more_esc = false;
    this.isFetchingEsc = false;
    this.prefetching_pages = false;
    this.resetFilters();

    if (this.tab == 'raised_tickets') this.getTickets(null);
    else if (this.tab == 'escalated_tickets') this.getEscalatedTickets(null);
    else this.getOtherTickets(null);
  }

  doRefresh(event) {
    this.display();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }

  clearEvent(event) {
    if (event) event.target.complete();
  }

  loadMore(event) {
    switch (this.tab) {
      case 'raised_tickets':
        this.getTickets(event);
        return;
      case 'assigned_tickets':
        this.getOtherTickets(event);
        return;
      case 'escalated_tickets':
        this.getEscalatedTickets(event);
        return;
    }
  }





  get showMainCwtPrefix(): boolean {
    const q = (this.activeSearchTerm || '').trim();
    return !q || /^\d+$/.test(q);
  }

  private formatSearchParam(rawQuery: string): string {
    const q = (rawQuery || '').trim();
    return /^\d+$/.test(q) ? 'CWT' + q : q;
  }



  get hasActiveFilters(): boolean {
    return (
      this.selectedDistrictFilter !== 'all' ||
      this.selectedTalukFilter !== 'all' ||
      this.selectedIssueTypeFilter !== 'all' ||
      !!this.selectedFromDate ||
      !!this.selectedToDate
    );
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.selectedDistrictFilter !== 'all') count++;
    if (this.selectedTalukFilter !== 'all') count++;
    if (this.selectedIssueTypeFilter !== 'all') count++;
    if (this.selectedFromDate || this.selectedToDate) count++;
    return count;
  }

  openFilterModal() { this.filterModalOpen = true; }

  resetFilters() {
    this.selectedDistrictFilter = 'all';
    this.selectedTalukFilter = 'all';
    this.selectedIssueTypeFilter = 'all';
    this.selectedFromDate = null;
    this.selectedToDate = null;
    this.cdr.detectChanges();
  }

  async openFilterDistrictSelector() {
    if (this.modalState) return;
    this.modalState = true;
    const modal = await this.modalCtrl.create({
      component: DistrictSelectorPage,
      cssClass: 'station-li-popup',
    });
    modal.onDidDismiss().then((dataReturned) => {
      this.modalState = false;
      const picked = dataReturned?.data?.district?.[0]?.district_name;
      if (picked) {
        this.selectedDistrictFilter = picked;
        this.selectedTalukFilter = 'all';
        this.prefetchRemainingPagesInBackground();
      }
    });
    await modal.present();
  }

  async openSortOptions() {
    const actionSheet = await this.actionSheetCtrl.create({
      header: 'Sort Tickets By',
      mode: 'ios',
      cssClass: 'custom-sort-sheet',
      buttons: [
        { text: 'Newest First', cssClass: this.sortOrder === 'newest' ? 'sort-option-selected' : '', handler: () => { this.sortOrder = 'newest'; this.cdr.detectChanges(); } },
        { text: 'Oldest First', cssClass: this.sortOrder === 'oldest' ? 'sort-option-selected' : '', handler: () => { this.sortOrder = 'oldest'; this.cdr.detectChanges(); } },
        { text: 'Ticket ID (High to Low)', cssClass: this.sortOrder === 'id_desc' ? 'sort-option-selected' : '', handler: () => { this.sortOrder = 'id_desc'; this.cdr.detectChanges(); } },
        { text: 'Ticket ID (Low to High)', cssClass: this.sortOrder === 'id_asc' ? 'sort-option-selected' : '', handler: () => { this.sortOrder = 'id_asc'; this.cdr.detectChanges(); } },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await actionSheet.present();
  }

  getUniqueOptions(key: string): string[] {
    let list = this.activeTabRawTickets;
    if (!Array.isArray(list)) return [];
    if (key === 'taluk' && this.selectedDistrictFilter !== 'all') {
      list = list.filter((t) => (t.district || '').trim().toLowerCase() === this.selectedDistrictFilter.toLowerCase());
    }
    return Array.from(new Set(list.map((i) => (i[key] ? String(i[key]).trim() : '')).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }

  get filteredSelectorOptions(): string[] {
    const all = this.getUniqueOptions(this.optionSelectorType);
    const q = this.optionSelectorSearch.trim().toLowerCase();
    return q ? all.filter((opt) => opt.toLowerCase().includes(q)) : all;
  }

  get visibleSelectorOptions(): string[] {
    return this.filteredSelectorOptions.slice(0, this.optionDisplayLimit);
  }

  get hasMoreSelectorOptions(): boolean {
    return this.optionDisplayLimit < this.filteredSelectorOptions.length || !this.isCurrentTabFullyLoaded();
  }

  openPaginatedOptionSelector(event: any, type: 'taluk' | 'difficulty', title: string) {
    this.optionPopoverEvent = event;
    this.optionSelectorType = type;
    this.optionSelectorTitle = title;
    this.optionSelectorSearch = '';
    this.optionDisplayLimit = 15;
    this.optionSelectorOpen = true;
  }

  loadMoreSelectorOptions(event: any) {
    this.optionDisplayLimit += 15;
    if (this.optionDisplayLimit >= this.filteredSelectorOptions.length && !this.isCurrentTabFullyLoaded()) {
      this.loadMore(event);
    } else {
      this.clearEvent(event);
    }
    this.cdr.detectChanges();
  }

  onOptionSearchChange() {
    this.optionDisplayLimit = 15;
    if (this.filteredSelectorOptions.length === 0 && !this.isCurrentTabFullyLoaded()) this.loadMore(null);
  }

  selectPaginatedOption(value: string) {
    if (this.optionSelectorType === 'taluk') this.selectedTalukFilter = value;
    else this.selectedIssueTypeFilter = value;
    this.optionSelectorOpen = false;
    this.cdr.detectChanges();
  }

  onMainFromDateChange(ev: any) {
    const val = ev?.detail?.value;
    const picked = Array.isArray(val) ? val[0] : val;
    if (picked) this.selectedFromDate = String(picked).split('T')[0];
    if (!this.isCurrentTabFullyLoaded()) this.prefetchRemainingPagesInBackground();
    this.cdr.detectChanges();
  }

  onMainToDateChange(ev: any) {
    const val = ev?.detail?.value;
    const picked = Array.isArray(val) ? val[0] : val;
    if (picked) this.selectedToDate = String(picked).split('T')[0];
    if (!this.isCurrentTabFullyLoaded()) this.prefetchRemainingPagesInBackground();
    this.cdr.detectChanges();
  }



  private prefetchRemainingPagesInBackground() {
    if (this.prefetching_pages || this.isCurrentTabFullyLoaded()) return;
    this.prefetching_pages = true;

    const fetchBatch = () => {
      if (this.isCurrentTabFullyLoaded()) {
        this.prefetching_pages = false;
        this.cdr.detectChanges();
        return;
      }
      const idx = this.tab === 'raised_tickets' ? 0 : 1;
      const startPage = this.current_page[idx];
      const reqs = [0, 1, 2, 3].map((offset) => {
        const page = startPage + offset;
        if (this.tab === 'raised_tickets') {
          const p: any = { v_id: this.vendor_id, page };
          const kw = this.formatSearchParam(this.raisedSearchTerm);
          if (kw) p.search = kw;
          return this.api.get_cw_tickets_by_raiser_id(p).pipe(catchError(() => of([])));
        }
        const p: any = { v_id: this.vendor_id, role: this.vendor_id, page };
        const kw = this.formatSearchParam(this.assignedSearchTerm);
        if (kw) p.search = kw;
        return this.api.get_cw_tickets_by_resolver_role(p).pipe(catchError(() => of([])));
      });

      forkJoin(reqs).subscribe((results: any[]) => {
        let reachedEnd = false;
        let combined: any[] = [];
        for (const pageData of results) {
          if (!Array.isArray(pageData) || pageData.length === 0) { reachedEnd = true; break; }
          combined = combined.concat(pageData);
        }
        if (combined.length > 0) {
          if (this.tab === 'raised_tickets') this.tickets = this.tickets.concat(combined);
          else this.other_tickets = this.other_tickets.concat(combined);
        }
        if (reachedEnd) {
          this.no_more_data[idx] = true;
          this.current_page[idx] = 0;
          this.prefetching_pages = false;
          this.cdr.detectChanges();
        } else {
          this.current_page[idx] = startPage + 4;
          this.cdr.detectChanges();
          fetchBatch();
        }
      });
    };
    fetchBatch();
  }

  getProcessedTickets(sourceList: any[]): any[] {
    if (!Array.isArray(sourceList)) return [];
    const fromStr = this.normalizeDateOnly(this.selectedFromDate);
    const toStr = this.normalizeDateOnly(this.selectedToDate);
    const currentSearch = this.activeSearchTerm;

    const filtered = sourceList.filter((ticket) => {
      if (currentSearch && !this.matchesStrictSearch(ticket, currentSearch)) {
        return false;
      }
      if (this.selectedDistrictFilter !== 'all' && (ticket.district || '').trim().toLowerCase() !== this.selectedDistrictFilter.toLowerCase()) return false;
      if (this.selectedTalukFilter !== 'all' && (ticket.taluk || '').trim().toLowerCase() !== this.selectedTalukFilter.toLowerCase()) return false;
      if (this.selectedIssueTypeFilter !== 'all' && (ticket.difficulty || '').trim().toLowerCase() !== this.selectedIssueTypeFilter.toLowerCase()) return false;

      if (fromStr || toStr) {
        const threads = Array.isArray(ticket.threads) ? ticket.threads : [];
        const last = threads.length ? threads[threads.length - 1] : null;
        if (Number(last?.status) === 100 || Number(ticket.ticket_status) === 100) return false;
        const raised = threads.find((th: any) => Number(th?.status) === 0) || threads[0];
        const raisedDateStr = this.normalizeDateOnly(raised?.date || ticket.timestamp);
        if (!raisedDateStr || (fromStr && raisedDateStr < fromStr) || (toStr && raisedDateStr > toStr)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (this.sortOrder === 'newest' || this.sortOrder === 'oldest') {
        const diff = this.getTicketRaisedTime(b) - this.getTicketRaisedTime(a);
        return this.sortOrder === 'newest' ? diff : -diff;
      }
      return this.sortOrder === 'id_desc' ? Number(b.id) - Number(a.id) : Number(a.id) - Number(b.id);
    });
  }

  private matchesStrictSearch(ticket: any, rawQuery: string): boolean {
    const query = (rawQuery || '').trim().toLowerCase();
    if (!query) return true;

    const ticketId = String(ticket?.t_id || '').trim().toLowerCase();
    const numericId = String(ticket?.id || '').trim().toLowerCase();
    const stationCode = String(ticket?.station_code || '').trim().toLowerCase();
    const issue = String(ticket?.difficulty || '').trim().toLowerCase();

    if (query.startsWith('cwt') || /^\d+$/.test(query)) {
      const strippedQuery = query.replace(/^cwt/, '');
      const strippedTicketId = ticketId.replace(/^cwt/, '');
      return (
        ticketId.includes(query) ||
        strippedTicketId.includes(strippedQuery) ||
        numericId.includes(strippedQuery)
      );
    }

    if (/^[a-z0-9_-]+$/i.test(query) && /\d/.test(query)) {
      return stationCode.includes(query);
    }

    return issue.includes(query);
  }

  private normalizeDateOnly(value: any): string | null {
    if (!value) return null;
    const str = String(Array.isArray(value) ? value[0] : value).trim();
    const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    const parsed = moment(str);
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : null;
  }

  private getTicketRaisedTime(ticket: any): number {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const raised = threads.find((th: any) => Number(th?.status) === 0) || threads[0];
    if (raised?.date) {
      const datePart = this.normalizeDateOnly(raised.date);
      const rawTime = raised.time ? String(raised.time).trim() : '00:00:00';
      const timePart = /^\d:\d{2}/.test(rawTime) ? '0' + rawTime : rawTime;
      if (datePart) {
        const parsed = new Date(`${datePart}T${timePart}`).getTime();
        if (!isNaN(parsed)) return parsed;
      }
    }
    return ticket?.timestamp ? new Date(String(ticket.timestamp).replace(' ', 'T')).getTime() : 0;
  }

  getElapsedHours(ticket: any): number {
    const opened = this.getTicketRaisedTime(ticket);
    return opened ? Math.max(0, Math.floor((Date.now() - opened) / 3600000)) : 0;
  }

  getElapsedLabel(ticket: any): string {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const last = threads.length ? threads[threads.length - 1] : null;
    if (Number(last?.status) === 100 || Number(ticket?.ticket_status) === 100) return 'Closed';
    const h = this.getElapsedHours(ticket);
    if (h < 1) return 'Just now';
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24), rem = h % 24;
    return rem > 0 ? `${d}d ${rem}h ago` : `${d}d ago`;
  }

  getTicketAgeClass(ticket: any): string {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const last = threads.length ? threads[threads.length - 1] : null;
    if (Number(last?.status) === 100 || Number(ticket?.ticket_status) === 100) return 'age-closed';
    const h = this.getElapsedHours(ticket);
    if (h >= 72) return 'age-critical';
    if (h >= 48) return 'age-warning';
    return 'age-fresh';
  }

  getTicketLifecycleLabel(ticket: any): string {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const last = threads.length ? threads[threads.length - 1] : null;
    if (Number(last?.status) === 100 || Number(ticket?.ticket_status) === 100) return 'Closed';
    const h = this.getElapsedHours(ticket);
    if (h >= 72) return 'Expired';
    if (h >= 24) return 'Ongoing';
    return 'New';
  }




  onTabSearch(ev: any) {
    const val = ev?.detail?.value || '';
    if (this.tab === 'raised_tickets') {
      this.raisedSearchTerm = val;
      this.raisedSearchRequestId++;
      this.current_page[0] = 1;
      this.no_more_data[0] = false;
      this.tickets = [];
      this.loading_tickets = true;
      this.getTickets(null);
    } else if (this.tab === 'assigned_tickets') {
      this.assignedSearchTerm = val;
      this.assignedSearchRequestId++;
      this.current_page[1] = 1;
      this.no_more_data[1] = false;
      this.other_tickets = [];
      this.loading_other_tickets = true;
      this.getOtherTickets(null);
    } else if (this.tab === 'escalated_tickets') {
      this.escalatedSearchTerm = val;
      this.current_page_esc = 1;
      this.no_more_esc = false;
      this.isFetchingEsc = false;
      this.escalated_tickets = [];
      this.loading_escalated_tickets = true;
      this.getEscalatedTickets(null);
    }
    this.cdr.detectChanges();
  }

  ngOnDestroy() {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }

    if (this.raisedSearchSub) this.raisedSearchSub.unsubscribe();
    if (this.assignedSearchSub) this.assignedSearchSub.unsubscribe();
    _router.unsubscribe();
  }

  getEscalatedTickets(event?: any) {
    if (this.no_more_esc || this.isFetchingEsc) {
      this.clearEvent(event);
      return;
    }

    this.isFetchingEsc = true;
    if (this.current_page_esc === 1) {
      this.loading_escalated_tickets = true;
    }

    const params: any = {
      scope: 'vendor',
      v_id: this.vendor_id,
      page: this.current_page_esc,
      limit: 10,
    };

    const keyword = this.formatSearchParam(this.escalatedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.api.get_escalated_tickets(params).subscribe({
      next: (res: any) => {
        this.isFetchingEsc = false;
        const data = Array.isArray(res?.tickets)
          ? res.tickets
          : Array.isArray(res)
            ? res
            : Array.isArray(res?.data)
              ? res.data
              : [];
        this.escalated_tickets =
          params.page === 1 ? data : this.escalated_tickets.concat(data);
        this.loading_escalated_tickets = false;

        if (data.length < 10) {
          this.no_more_esc = true;
        } else {
          this.current_page_esc++;
        }
        this.clearEvent(event);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isFetchingEsc = false;
        this.loading_escalated_tickets = false;
        console.error('Escalated tickets fetch error:', err);
        this.clearEvent(event);
      },
    });
  }


  get activeSearchTerm(): string {
    if (this.tab === 'raised_tickets') return this.raisedSearchTerm;
    if (this.tab === 'escalated_tickets') return this.escalatedSearchTerm;
    return this.assignedSearchTerm;
  }

  get activeTabRawTickets(): any[] {
    if (this.tab === 'raised_tickets') return this.tickets;
    if (this.tab === 'escalated_tickets') return this.escalated_tickets;
    return this.other_tickets;
  }

  private isCurrentTabFullyLoaded(): boolean {
    if (this.tab === 'raised_tickets') return !!this.no_more_data[0];
    if (this.tab === 'escalated_tickets') return !!this.no_more_esc;
    return !!this.no_more_data[1];
  }

  get isInfiniteScrollDisabled(): boolean {
    if (this.selectedFromDate || this.selectedToDate) return true;
    if (this.tab === 'raised_tickets') return !!this.no_more_data[0] || this.loading_tickets;
    if (this.tab === 'escalated_tickets') return !!this.no_more_esc || this.loading_escalated_tickets;
    return !!this.no_more_data[1] || this.loading_other_tickets;
  }
}
