import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { ActionSheetController, AlertController, LoadingController, ModalController, NavController, ToastController } from '@ionic/angular';
import { ApiService } from 'src/app/providers/api.service';
import { DistrictSelectorPage } from '../district-selector/district-selector.page';
import * as moment from 'moment';
import { AuthService } from 'src/app/guard/auth.service';
import { RefreshHelperService } from 'src/app/helper/refresh-helper.service';

import { forkJoin, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
var _router;
@Component({
  selector: 'app-view-status-admin-2',
  templateUrl: './view-status-admin-2.page.html',
  styleUrls: ['./view-status-admin-2.page.scss'],
})
export class ViewStatusAdmin2Page implements OnInit {
  role;
  username;
  rr;



  filtereditems: any;
  searchTerm: string = '';
  districtSearchRequestId = 0;
  modalState = false;
  public tickets: any = [];
  public all_tickets: any = [];
  public raised_tickets: any = [];
  public unassigned_tickets: any = [];
  public hq_tickets: any = [];
  public overall_tickets: any = [];
  public payment_tickets: any = [];
  loading_tickets = true;
  loading_all_tickets = true;
  loading_unassigned_tickets = true;
  loading_raised_tickets = true;
  loading_hq_tickets = true;
  loading_overall_tickets = false;
  loading_payment_tickets = false;

  reassignModalOpen: boolean = false;
  selectedReassignTicket: any = null;
  activeVendors: any[] = [];
  vendorSearchTerm: string = '';
  loadingVendors: boolean = false;
  reassigningVendor: boolean = false;

  tab = 'assigned_tickets';
  tab2 = 'HQ';
  prefetching_pages: boolean = false;


  optionSelectorOpen: boolean = false;
  optionSelectorType: 'taluk' | 'difficulty' = 'taluk';
  optionSelectorTitle: string = '';
  optionSelectorSearch: string = '';
  optionDisplayLimit: number = 15;
  loadingMoreOptions: boolean = false;


  public dm_raised_tickets: any = [];
  loading_dm_raised_tickets = true;
  no_more_data = [false, false, false, false, false, false, false];
  isFetching = [false, false, false, false, false, false, false];
  current_page = [1, 1, 1, 1, 1, 1, 1];

  dmRaisedSearchTerm: string = '';
  dmRaisedSearchRequestId = 0;
  dmRaisedSearchSub: Subscription;

  optionPopoverEvent: any = null;





  loading_filter_options: boolean = false;
  districtId: string = '2'; // Replace '1' with Chennai's exact district_id in your DB/DistrictSelectorPage
  districtName: string = 'Chennai';

  districtFilterModalOpen: boolean = false;
  selectedDistrictStation: string = 'all';
  districtDateFrom: string | null = null;
  districtDateTo: string | null = null;
  todayIso: string = moment().format('YYYY-MM-DD');
  filtering_district_tickets: boolean = false;



  paymentSearchTerm: string = '';
  paymentSearchRequestId = 0;

  assignedSearchTerm: string = '';
  assignedSearchRequestId = 0;
  assignedSearchSub: Subscription;

  unassignedSearchTerm: string = '';
  unassignedSearchRequestId = 0;
  unassignedSearchSub: Subscription;

  raisedSearchTerm: string = '';
  raisedSearchRequestId = 0;
  raisedSearchSub: Subscription;

  previousUrl;
  refreshSubscription;
  paymentSearchSub: Subscription;
  reload = true;
  _moment;


  public escalated_tickets: any[] = [];
  loading_escalated_tickets = true;
  current_page_esc = 1;
  no_more_esc = false;
  isFetchingEsc = false;
  escalatedSearchTerm: string = '';

  // Filter & Sort State
  selectedStatusFilter: string = 'all';
  selectedDistrictFilter: string = 'all';
  selectedTalukFilter: string = 'all';
  selectedIssueTypeFilter: string = 'all';
  selectedRaiserFilter: string = 'all';
  selectedFromDate: string | null = null;
  selectedToDate: string | null = null;
  sortOrder: 'newest' | 'oldest' | 'id_desc' | 'id_asc' = 'newest';
  filterModalOpen: boolean = false;

  constructor(
    private router: Router,
    private nav: NavController,
    private http: HttpClient,
    private api: ApiService,
    private authService: AuthService,
    private modalCtrl: ModalController,
    private actRoute: ActivatedRoute,
    private actionSheetCtrl: ActionSheetController,
    private cdr: ChangeDetectorRef,
    private refreshHelper: RefreshHelperService,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
  ) {
    this.role = localStorage.getItem('role');
    this.rr = localStorage.getItem('_role');
    this.username = localStorage.getItem('username');
    if (this.role == '1') {
      this.current_page = [1, 1, 1, 1, 1, 1];
    }

    this._moment = moment;
  }
  // 0-raise
  // 1-assigned
  // 2-yet to be addressed
  // 3-being addressed
  // 4-being addressed



  // ngOnInit() {
  //   this.actRoute.queryParams.subscribe((params) => {
  //     this.tab = params['tab'];
  //     this.tab2 = params['tab2'] ? params['tab2'] : null;

  //     if (this.tab === 'others_admin' && this.tab2 === 'district') {
  //       this.initDefaultDistrict();
  //     }
  //   });

  //   _router = this.router.events.subscribe((event) => {
  //     if (event instanceof NavigationEnd) {
  //       if (
  //         this.previousUrl == '/ticket-system/ticket-resolver-action' ||
  //         this.previousUrl == '/ticket-system/ticket-raiser-action'
  //       ) {
  //         this.reload = false;
  //       }
  //       this.previousUrl = event.url;
  //     }
  //   });



  // }

  ngOnInit() {
    this.actRoute.queryParams.subscribe((params) => {
      this.tab = params['tab'];
      this.tab2 = params['tab2'] ? params['tab2'] : null;
      // Removed initDefaultDistrict() here so ionViewDidEnter -> display() is the single loader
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
      }
    });
  }

  display() {
    this.loading_tickets = true;
    this.loading_all_tickets = true;
    this.loading_raised_tickets = true;
    this.loading_unassigned_tickets = true;
    this.loading_payment_tickets = true;
    this.raised_tickets = [];
    this.all_tickets = [];
    this.tickets = [];
    this.unassigned_tickets = [];
    this.payment_tickets = [];
    this.overall_tickets = [];
    this.prefetching_pages = false;

    this.loading_dm_raised_tickets = true;
    this.dm_raised_tickets = [];

    this.loading_escalated_tickets = true;
    this.escalated_tickets = [];
    this.current_page_esc = 1;
    this.no_more_esc = false;
    this.isFetchingEsc = false;

    this.no_more_data = [false, false, false, false, false, false, false];
    this.isFetching = [false, false, false, false, false, false, false];
    this.current_page = [1, 1, 1, 1, 1, 1, 1];
    this.resetFilters();

    if (this.tab === 'others_admin' && this.tab2 === 'district') {
      if (!this.districtId) {
        this.districtId = '2';
        this.districtName = 'Chennai';
      }
      this.loading_overall_tickets = true;
    }
    this.loadMore(null);
  }


  initDefaultDistrict() {
    if (!this.districtId) {
      this.districtId = '2'; // Match Chennai's district_id from DistrictSelectorPage
      this.districtName = 'Chennai';
    }

    if (this.overall_tickets.length === 0) {
      this.loading_overall_tickets = true;
      this.no_more_data[4] = false;
      this.current_page[4] = 1;
      this.getOverallTickets(null, this.districtId);
    }
  }
  closeModal() {
    this.router.navigateByUrl('/ticket-system');
  }



  openTicketRaiserAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-raiser-action', {
      state: { ticket_id: ticketId },
    });
  }

  ionViewDidEnter() {
    if (this.reload) this.display();
  }

  // display() {
  //   this.loading_tickets = true;
  //   this.loading_all_tickets = true;
  //   this.loading_raised_tickets = true;
  //   this.loading_unassigned_tickets = true;
  //   this.loading_payment_tickets = true;
  //   this.raised_tickets = [];
  //   this.all_tickets = [];
  //   this.tickets = [];
  //   this.unassigned_tickets = [];
  //   this.payment_tickets = [];
  //   this.no_more_data = [false, false, false, false, false, false];
  //   this.current_page = [1, 1, 1, 1, 1, 1];
  //   this.prefetching_pages = false;
  //   this.resetFilters();


  //   if (this.tab === 'others_admin' && this.tab2 === 'district') {
  //     if (!this.districtId) {
  //       this.districtId = '2';
  //       this.districtName = 'Chennai';
  //     }
  //     this.loading_overall_tickets = true;
  //   }
  //   this.loadMore(null);
  // }

  doRefresh(event) {
    this.display();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }



  getRaisedTickets(event: any) {
    if (this.no_more_data[0]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[0]) {
      return; // Let the active request finish and call event.target.complete()
    }

    this.isFetching[0] = true;
    if (this.current_page[0] === 1) {
      this.loading_raised_tickets = true;
    }

    const requestId = this.raisedSearchRequestId;
    const params: any = {
      v_id: this.username,
      page: this.current_page[0],
    };
    if (this.role == '1') {
      params.type = '0';
    }
    const keyword = this.formatSearchParam(this.raisedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.raisedSearchSub = this.api
      .get_cw_tickets_by_raiser_id(params)
      .subscribe({
        next: (data: any) => {
          this.isFetching[0] = false;
          if (requestId !== this.raisedSearchRequestId) {
            this.clearEvent(event);
            return;
          }

          if (!Array.isArray(data) || data.length === 0) {
            this.no_more_data[0] = true;
            this.loading_raised_tickets = false;
            this.clearEvent(event);
            return;
          }

          this.raised_tickets = this.raised_tickets.concat(data);
          this.current_page[0]++;
          this.loading_raised_tickets = false;
          this.clearEvent(event);

          // If a filter is active and screen has too few visible matches, auto-load next page
          this.autoLoadIfFilterNeedsMore(event, this.raised_tickets, 0);
        },
        error: (err) => {
          this.isFetching[0] = false;
          if (requestId === this.raisedSearchRequestId) {
            this.loading_raised_tickets = false;
          }
          console.error('Raised ticket error:', err);
          this.clearEvent(event);
        },
      });
  }

  private autoLoadIfFilterNeedsMore(event: any, rawList: any[], pageIndex: number) {
    if (!this.hasActiveFilters || this.no_more_data[pageIndex]) return;

    const visibleCount = this.getProcessedTickets(rawList).length;
    if (visibleCount < 5) {
      // Load next page automatically until at least 5 filtered tickets are visible
      // or no_more_data becomes true
      this.loadMore(null);
    }
  }
  filterRaisedTickets(ev: any) {
    if (this.raisedSearchSub) {
      this.raisedSearchSub.unsubscribe();
    }
    this.raisedSearchTerm = ev.detail.value || '';
    this.raisedSearchRequestId++;
    this.current_page[0] = 1;
    this.no_more_data[0] = false;
    this.isFetching[0] = false;
    this.raised_tickets = [];
    this.loading_raised_tickets = true;

    this.getRaisedTickets(null);
  }

  getTickets(event: any) {
    if (this.no_more_data[1]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[1]) {
      return;
    }

    this.isFetching[1] = true;
    if (this.current_page[1] === 1) {
      this.loading_tickets = true;
    }

    const requestId = this.assignedSearchRequestId;

    const params: { r_id: any; page: number; search?: string } = {
      r_id: this.username,
      page: this.current_page[1],
    };

    const keyword = this.formatSearchParam(this.assignedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.assignedSearchSub = this.api
      .get_cw_tickets_by_resolver_id(params)
      .subscribe({
        next: (data: any) => {
          this.isFetching[1] = false;
          if (requestId !== this.assignedSearchRequestId) {
            this.clearEvent(event);
            return;
          }

          if (!Array.isArray(data) || data.length === 0) {
            this.no_more_data[1] = true;
            this.loading_tickets = false;
            this.clearEvent(event);
            return;
          }

          this.tickets = this.tickets.concat(data);
          this.current_page[1]++;
          this.loading_tickets = false;
          this.clearEvent(event);

          this.autoLoadIfFilterNeedsMore(event, this.tickets, 1);
        },
        error: (error) => {
          this.isFetching[1] = false;
          if (requestId === this.assignedSearchRequestId) {
            this.loading_tickets = false;
          }
          console.error('Assigned ticket search error:', error);
          this.clearEvent(event);
        },
      });
  }

  filterAssignedTickets(ev: any) {
    if (this.assignedSearchSub) {
      this.assignedSearchSub.unsubscribe();
    }
    this.assignedSearchTerm = ev.detail.value || '';
    this.assignedSearchRequestId++;
    this.current_page[1] = 1;
    this.no_more_data[1] = false;
    this.isFetching[1] = false;
    this.tickets = [];
    this.loading_tickets = true;

    this.getTickets(null);
  }





  getAllTickets(event) {
    if (this.no_more_data[2]) {
      this.clearEvent(event);
      return;
    }
    let params = {
      r_id: this.username,
      page: this.current_page[2],
    };

    this.api
      .get_all_cw_tickets_by_resolver_id(params)
      .subscribe((data: any) => {
        if (data.length === 0 && !this.loading_all_tickets) {
          this.no_more_data[2] = true;
          this.current_page[2] = 0;

          this.clearEvent(event);
          return;
        }
        this.all_tickets = this.all_tickets.concat(data);
        this.loading_all_tickets = false;
        console.log('all tickets are..', this.all_tickets);
        this.current_page[2]++;
        this.clearEvent(event);
      });
  }



  getunassignedTickets(event: any) {
    if (this.no_more_data[2]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[2]) {
      return;
    }

    this.isFetching[2] = true;
    if (this.current_page[2] === 1) {
      this.loading_unassigned_tickets = true;
    }

    const requestId = this.unassignedSearchRequestId;

    const params: { role: string; page: number; search?: string } = {
      role: this.role + '_unassigned',
      page: this.current_page[2],
    };

    const keyword = this.formatSearchParam(this.unassignedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.unassignedSearchSub = this.api
      .get_cw_tickets_by_admin_role(params)
      .subscribe({
        next: (data: any) => {
          this.isFetching[2] = false;
          if (requestId !== this.unassignedSearchRequestId) {
            this.clearEvent(event);
            return;
          }

          if (!Array.isArray(data) || data.length === 0) {
            this.no_more_data[2] = true;
            this.loading_unassigned_tickets = false;
            this.clearEvent(event);
            return;
          }

          this.unassigned_tickets = this.unassigned_tickets.concat(data);
          this.current_page[2]++;
          this.loading_unassigned_tickets = false;
          this.clearEvent(event);

          this.autoLoadIfFilterNeedsMore(event, this.unassigned_tickets, 2);
        },
        error: (error) => {
          this.isFetching[2] = false;
          if (requestId === this.unassignedSearchRequestId) {
            this.loading_unassigned_tickets = false;
          }
          console.error('Unassigned ticket search error:', error);
          this.clearEvent(event);
        },
      });
  }

  filterUnassignedTickets(ev: any) {
    if (this.unassignedSearchSub) {
      this.unassignedSearchSub.unsubscribe();
    }
    this.unassignedSearchTerm = ev.detail.value || '';
    this.unassignedSearchRequestId++;
    this.current_page[2] = 1;
    this.no_more_data[2] = false;
    this.isFetching[2] = false;
    this.unassigned_tickets = [];
    this.loading_unassigned_tickets = true;

    this.getunassignedTickets(null);
  }



  getOverallTickets(event: any, dis_id: any) {
    if (this.no_more_data[4]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[4]) {
      return;
    }

    this.isFetching[4] = true;
    const requestId = this.districtSearchRequestId;

    const params: any = {
      d_id: dis_id,
      page: this.current_page[4],
    };

    if (this.selectedDistrictStation && this.selectedDistrictStation !== 'all') {
      params.station_code = this.selectedDistrictStation;
    }

    const keyword = (this.searchTerm || '').trim();
    if (keyword) {
      if (/^cwt/i.test(keyword) || /^\d+$/.test(keyword)) {
        const numericPart = keyword.replace(/^cwt/i, '');
        params.t_id = 'CWT' + numericPart;
      } else {
        params.search = keyword;
      }
    }

    const req$ =
      this.role == 'ven_master'
        ? this.api.get_cw_tickets_districtwise_ven(params)
        : this.api.get_cw_tickets_districtwise(params);

    req$.subscribe({
      next: (data: any) => {
        this.isFetching[4] = false;
        if (requestId !== this.districtSearchRequestId) {
          this.clearEvent(event);
          return;
        }

        if (!Array.isArray(data) || data.length === 0) {
          this.no_more_data[4] = true;
          this.loading_overall_tickets = false;
          this.clearEvent(event);
          return;
        }

        this.overall_tickets = this.overall_tickets.concat(data);
        this.current_page[4]++;
        this.loading_overall_tickets = false;
        this.clearEvent(event);

        // If district filters are active and fewer than 5 rows match, fetch next page
        if (
          this.hasDistrictTabFilters &&
          !this.no_more_data[4] &&
          this.getFilteredDistrictTickets().length < 5
        ) {
          this.loadMore(null);
        }
      },
      error: () => {
        this.isFetching[4] = false;
        if (requestId === this.districtSearchRequestId) {
          this.no_more_data[4] = true;
          this.loading_overall_tickets = false;
        }
        this.clearEvent(event);
      },
    });
  }

  getAdminAllTickets(event) {
    if (this.no_more_data[3]) {
      this.clearEvent(event);
      return;
    }
    let params = {
      page: this.current_page[3],
    };

    this.api.get_other_cw_tickets_by_admin(params).subscribe((data: any) => {
      if (data.length === 0 && !this.loading_hq_tickets) {
        this.no_more_data[3] = true;
        this.current_page[3] = 0;

        this.clearEvent(event);
        return;
      }
      this.hq_tickets = this.hq_tickets.concat(data);
      this.loading_hq_tickets = false;
      console.log('hq tickets are..', this.hq_tickets);
      this.current_page[3]++;
      this.clearEvent(event);
    });
  }



  getPaymentTickets(event: any) {
    if (this.no_more_data[5]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[5]) {
      return;
    }

    this.isFetching[5] = true;
    if (this.current_page[5] === 1) {
      this.loading_payment_tickets = true;
    }

    const requestId = this.paymentSearchRequestId;

    const params: any = {
      page: this.current_page[5],
      r_id: this.username,
    };

    const keyword = this.formatSearchParam(this.paymentSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.paymentSearchSub = this.api
      .get_payment_involved_tickets_by_raiser_id(params)
      .subscribe({
        next: (data: any) => {
          this.isFetching[5] = false;
          if (requestId !== this.paymentSearchRequestId) {
            this.clearEvent(event);
            return;
          }

          if (!Array.isArray(data) || data.length === 0) {
            this.no_more_data[5] = true;
            this.loading_payment_tickets = false;
            this.clearEvent(event);
            return;
          }

          this.payment_tickets = this.payment_tickets.concat(data);
          this.current_page[5]++;
          this.loading_payment_tickets = false;
          this.clearEvent(event);

          this.autoLoadIfFilterNeedsMore(event, this.payment_tickets, 5);
        },
        error: (error) => {
          this.isFetching[5] = false;
          if (requestId === this.paymentSearchRequestId) {
            this.loading_payment_tickets = false;
          }
          console.error('Payment ticket search error:', error);
          this.clearEvent(event);
        },
      });
  }

  filterPaymentTickets(ev: any) {
    if (this.paymentSearchSub) {
      this.paymentSearchSub.unsubscribe();
    }
    this.paymentSearchTerm = ev.detail.value || '';
    this.paymentSearchRequestId++;
    this.current_page[5] = 1;
    this.no_more_data[5] = false;
    this.isFetching[5] = false;
    this.payment_tickets = [];
    this.loading_payment_tickets = true;

    this.getPaymentTickets(null);
  }

  tab2Handler(e) {
    console.log(e.target.value);
    if (e.target.value == 'district') {
    }
  }

  // clearEvent(event) {
  //   if (event) event.target.complete();
  // }


  clearEvent(event: any) {
    this.cdr.detectChanges();
    if (event && event.target) {
      event.target.complete();
    }
  }
  // findLastThread(threads) {
  //   if (threads) {
  //     const filteredThreads = threads.filter((thread) =>
  //       [0, 1, 3, 50, 100].includes(thread.status)
  //     );
  //     if (filteredThreads.length > 0) {
  //       return filteredThreads[filteredThreads.length - 1];
  //     }
  //   }
  //   return null;
  // }


  async presentDistrictSelector() {
    if (!this.modalState) {
      this.modalState = true;
      const modal = await this.modalCtrl.create({
        component: DistrictSelectorPage,
        cssClass: 'station-li-popup',
      });

      modal.onDidDismiss().then((dataReturned) => {
        if (
          dataReturned?.data?.district &&
          dataReturned.data.district.length !== 0
        ) {
          this.districtId = dataReturned.data.district[0].district_id;
          this.districtName = dataReturned.data.district[0].district_name;

          // Reset station/date filters when switching to a new district
          this.resetDistrictTabFilters();

          this.loading_overall_tickets = true;
          this.overall_tickets = [];
          this.no_more_data[4] = false;
          this.current_page[4] = 1;

          if (!this.searchTerm || this.searchTerm.trim() === '') {
            this.getOverallTickets(null, this.districtId);
          } else {
            this.fetchSearchResults(this.searchTerm.trim());
          }
        }
        this.modalState = false;
      });

      return await modal.present();
    }
  }


  filterItems(ev: any) {
    const rawVal = ev?.detail?.value ?? ev?.target?.value ?? '';
    this.searchTerm = String(rawVal).trim();

    if (this.searchTerm.length >= 1) {
      this.fetchSearchResults(this.searchTerm);
    } else {
      this.resetSearch();
    }
  }

  resetSearch() {
    this.searchTerm = '';
    this.filtereditems = null;
    this.districtSearchRequestId++;

    if (!this.districtId) {
      this.districtId = '1'; // Default Chennai ID
      this.districtName = 'Chennai';
    }

    this.loading_overall_tickets = true;
    this.overall_tickets = [];
    this.no_more_data[4] = false;
    this.current_page[4] = 1;
    this.cdr.detectChanges();

    this.getOverallTickets(null, this.districtId);
  }








  onTabSearch(ev: any) {
    if (this.tab === 'vendor_payment_tickets') {
      this.filterPaymentTickets(ev);
    } else if (this.tab === 'assigned_tickets') {
      this.filterAssignedTickets(ev);
    } else if (this.tab === 'unassigned_tickets') {
      this.filterUnassignedTickets(ev);
    } else if (this.tab === 'raised_tickets') {
      this.filterRaisedTickets(ev);
    } else if (this.tab === 'raised_dm_tickets') {
      this.filter_DM_RaisedTickets(ev);
    }
    else if (this.tab === 'escalated_tickets') {
      this.filterEscalatedTickets(ev);
    }
  }

  onTabDistrictFilterChange() {
    this.selectedTalukFilter = 'all';
  }

  get activeSearchTerm(): string {
    if (this.tab === 'vendor_payment_tickets') return this.paymentSearchTerm;
    if (this.tab === 'assigned_tickets') return this.assignedSearchTerm;
    if (this.tab === 'unassigned_tickets') return this.unassignedSearchTerm;
    if (this.tab === 'raised_tickets') return this.raisedSearchTerm;
    if (this.tab === 'raised_dm_tickets') return this.dmRaisedSearchTerm;
    if (this.tab === 'escalated_tickets') return this.escalatedSearchTerm;
    return '';
  }



  // Sort and filter methods
  get activeTabRawTickets(): any[] {
    switch (this.tab) {
      case 'raised_tickets':
        return this.raised_tickets;
      case 'assigned_tickets':
        return this.tickets;
      case 'unassigned_tickets':
        return this.unassigned_tickets;
      case 'vendor_payment_tickets':
        return this.payment_tickets;
      case 'raised_dm_tickets':
        return this.dm_raised_tickets;
      case 'escalated_tickets':
        return this.escalated_tickets;
      default:
        return [];
    }
  }



  // Helper to get the latest status text from a ticket's threads
  getTicketCurrentStatus(ticket: any): string {

    return ticket?.difficulty ? String(ticket.difficulty).trim() : '';
  }

  // Dynamically extract all unique statuses from the loaded tickets
  getUniqueStatusOptions(): string[] {
    const list = this.activeTabRawTickets;
    if (!Array.isArray(list)) return [];

    const statuses = list
      .map((ticket) => this.getTicketCurrentStatus(ticket))
      .filter((status) => status !== '');

    return Array.from(new Set(statuses)).sort((a, b) => a.localeCompare(b));
  }

  getUniqueOptions(key: string): string[] {
    let list = this.activeTabRawTickets;
    if (!Array.isArray(list)) return [];

    // Narrow taluks to the selected district if one is picked
    if (key === 'taluk' && this.selectedDistrictFilter !== 'all') {
      list = list.filter(
        (t) =>
          (t.district || '').trim().toLowerCase() ===
          this.selectedDistrictFilter.toLowerCase()
      );
    }

    const values = list
      .map((item) => {
        if (key === 'raiser_name') {
          return (item.raiser_name || item.ticket_owner || '').trim();
        }
        return item[key] ? String(item[key]).trim() : '';
      })
      .filter((val) => val !== '');

    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }



  get hasDistrictTabFilters(): boolean {
    return (
      this.selectedDistrictStation !== 'all' ||
      !!this.districtDateFrom ||
      !!this.districtDateTo
    );
  }

  get districtTabFilterCount(): number {
    let count = 0;
    if (this.selectedDistrictStation !== 'all') count++;
    if (this.districtDateFrom || this.districtDateTo) count++;
    return count;
  }



  getDistrictStationOptions(): string[] {
    if (!Array.isArray(this.overall_tickets)) return [];
    const stations = this.overall_tickets
      .map((t) => (t.station_code ? String(t.station_code).trim() : ''))
      .filter((s) => s !== '');
    return Array.from(new Set(stations)).sort((a, b) => a.localeCompare(b));
  }




  getFilteredDistrictTickets(): any[] {
    if (!Array.isArray(this.overall_tickets)) return [];

    const fromStr = this.normalizeDateOnly(this.districtDateFrom);
    const toStr = this.normalizeDateOnly(this.districtDateTo);

    return this.overall_tickets.filter((ticket) => {


      if (this.searchTerm && !this.matchesStrictSearch(ticket, this.searchTerm)) {
        return false;
      }


      if (
        this.selectedDistrictStation !== 'all' &&
        (ticket.station_code || '').trim().toLowerCase() !==
        this.selectedDistrictStation.toLowerCase()
      ) {
        return false;
      }

      if (fromStr || toStr) {
        const lastThread =
          Array.isArray(ticket.threads) && ticket.threads.length > 0
            ? ticket.threads[ticket.threads.length - 1]
            : null;
        if (Number(lastThread?.status) === 100) {
          return false;
        }

        const rawDate = ticket.threads?.[0]?.date || ticket.timestamp;
        const ticketDateStr = this.normalizeDateOnly(rawDate);

        if (!ticketDateStr) return false;
        if (fromStr && ticketDateStr < fromStr) return false;
        if (toStr && ticketDateStr > toStr) return false;
      }

      return true;
    });
  }



  async onDistrictFilterChange() {
    this.filtering_district_tickets = true;
    this.cdr.detectChanges();

    if (
      this.districtId &&
      this.hasDistrictTabFilters &&
      this.getFilteredDistrictTickets().length === 0 &&
      !this.no_more_data[4]
    ) {
      await this.fetchRemainingDistrictPages();
    }

    setTimeout(() => {
      this.filtering_district_tickets = false;
      this.cdr.detectChanges();
    }, 250);
  }




  private fetchRemainingDistrictPages(): Promise<void> {
    return new Promise((resolve) => {
      const fetchNext = () => {
        if (
          this.no_more_data[4] ||
          this.getFilteredDistrictTickets().length > 0
        ) {
          resolve();
          return;
        }

        const params: any = {
          d_id: this.districtId,
          page: this.current_page[4],
        };

        if (this.selectedDistrictStation && this.selectedDistrictStation !== 'all') {
          params.station_code = this.selectedDistrictStation;
        }

        const keyword = (this.searchTerm || '').trim();
        if (keyword) {
          if (/^cwt/i.test(keyword) || /^\d+$/.test(keyword)) {
            const numericPart = keyword.replace(/^cwt/i, '');
            params.t_id = 'CWT' + numericPart;
          } else {
            params.search = keyword;
          }
        }

        const req$ =
          this.role == 'ven_master'
            ? this.api.get_cw_tickets_districtwise_ven(params)
            : this.api.get_cw_tickets_districtwise(params);

        req$.subscribe({
          next: (data: any) => {
            if (!Array.isArray(data) || data.length === 0) {
              this.no_more_data[4] = true;
              this.current_page[4] = 0;
              resolve();
              return;
            }
            this.overall_tickets = this.overall_tickets.concat(data);
            this.current_page[4]++;
            fetchNext();
          },
          error: () => resolve(),
        });
      };

      fetchNext();
    });
  }

  clearDistrictDates() {
    this.districtDateFrom = null;
    this.districtDateTo = null;
    this.onDistrictFilterChange();
  }

  resetDistrictTabFilters() {
    this.selectedDistrictStation = 'all';
    this.districtDateFrom = null;
    this.districtDateTo = null;
    this.onDistrictFilterChange();
  }

  private isCurrentTabFullyLoaded(): boolean {
    switch (this.tab) {
      case 'raised_tickets':
        return this.no_more_data[0];
      case 'assigned_tickets':
        return this.no_more_data[1];
      case 'unassigned_tickets':
        return this.no_more_data[2];
      case 'vendor_payment_tickets':
        return this.no_more_data[5];
      case 'escalated_tickets':
        return this.no_more_esc;
      default:
        return true;
    }
  }

  private fetchAllRemainingPagesForActiveTab(): Promise<void> {
    return new Promise((resolve) => {
      const fetchNextPage = () => {
        if (this.isCurrentTabFullyLoaded()) {
          resolve();
          return;
        }

        if (this.tab === 'raised_tickets') {
          const params: any = { v_id: this.username, page: this.current_page[0] };
          if (this.role == '1') params.type = '0';
          if (this.raisedSearchTerm?.trim()) params.search = this.raisedSearchTerm.trim();

          this.api.get_cw_tickets_by_raiser_id(params).subscribe({
            next: (data: any) => {
              if (!Array.isArray(data) || data.length === 0) {
                this.no_more_data[0] = true;
                this.current_page[0] = 0;
                resolve();
                return;
              }
              this.raised_tickets = this.raised_tickets.concat(data);
              this.current_page[0]++;
              fetchNextPage();
            },
            error: () => resolve(),
          });
        } else if (this.tab === 'assigned_tickets') {
          const params: any = { r_id: this.username, page: this.current_page[1] };
          if (this.assignedSearchTerm?.trim()) params.search = this.assignedSearchTerm.trim();

          this.api.get_cw_tickets_by_resolver_id(params).subscribe({
            next: (data: any) => {
              if (!Array.isArray(data) || data.length === 0) {
                this.no_more_data[1] = true;
                this.current_page[1] = 0;
                resolve();
                return;
              }
              this.tickets = this.tickets.concat(data);
              this.current_page[1]++;
              fetchNextPage();
            },
            error: () => resolve(),
          });
        } else if (this.tab === 'unassigned_tickets') {
          const params: any = { role: this.role + '_unassigned', page: this.current_page[2] };
          if (this.unassignedSearchTerm?.trim()) params.search = this.unassignedSearchTerm.trim();

          this.api.get_cw_tickets_by_admin_role(params).subscribe({
            next: (data: any) => {
              if (!Array.isArray(data) || data.length === 0) {
                this.no_more_data[2] = true;
                this.current_page[2] = 0;
                resolve();
                return;
              }
              this.unassigned_tickets = this.unassigned_tickets.concat(data);
              this.current_page[2]++;
              fetchNextPage();
            },
            error: () => resolve(),
          });
        } else if (this.tab === 'vendor_payment_tickets') {
          const params: any = { page: this.current_page[5], r_id: this.username };
          if (this.paymentSearchTerm?.trim()) params.search = this.paymentSearchTerm.trim();

          this.api.get_payment_involved_tickets_by_raiser_id(params).subscribe({
            next: (data: any) => {
              if (!Array.isArray(data) || data.length === 0) {
                this.no_more_data[5] = true;
                this.current_page[5] = 0;
                resolve();
                return;
              }
              this.payment_tickets = this.payment_tickets.concat(data);
              this.current_page[5]++;
              fetchNextPage();
            },
            error: () => resolve(),
          });
        } else {
          resolve();
        }
      };

      fetchNextPage();
    });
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




  private stopActiveTabLoader() {
    if (this.tab === 'raised_tickets') this.loading_raised_tickets = false;
    else if (this.tab === 'assigned_tickets') this.loading_tickets = false;
    else if (this.tab === 'unassigned_tickets') this.loading_unassigned_tickets = false;
    else if (this.tab === 'vendor_payment_tickets') this.loading_payment_tickets = false;
  }







  get isTabDataLoading(): boolean {
    return (
      this.prefetching_pages ||
      (this.tab === 'raised_tickets' && this.loading_raised_tickets) ||
      (this.tab === 'assigned_tickets' && this.loading_tickets) ||
      (this.tab === 'unassigned_tickets' && this.loading_unassigned_tickets) ||
      (this.tab === 'vendor_payment_tickets' && this.loading_payment_tickets)
    );
  }



  async openSortOptions() {


    const actionSheet = await this.actionSheetCtrl.create({
      header: 'Sort Tickets By',
      mode: 'ios',
      cssClass: 'custom-sort-sheet',
      buttons: [
        {
          text: 'Newest First',
          cssClass: this.sortOrder === 'newest' ? 'sort-option-selected' : '',
          handler: () => {
            this.sortOrder = 'newest';
            this.cdr.detectChanges();
          },
        },
        {
          text: 'Oldest First',
          cssClass: this.sortOrder === 'oldest' ? 'sort-option-selected' : '',
          handler: () => {
            this.sortOrder = 'oldest';
            this.cdr.detectChanges();
          },
        },
        {
          text: 'Ticket ID (High to Low)',
          cssClass: this.sortOrder === 'id_desc' ? 'sort-option-selected' : '',
          handler: () => {
            this.sortOrder = 'id_desc';
            this.cdr.detectChanges();
          },
        },
        {
          text: 'Ticket ID (Low to High)',
          cssClass: this.sortOrder === 'id_asc' ? 'sort-option-selected' : '',
          handler: () => {
            this.sortOrder = 'id_asc';
            this.cdr.detectChanges();
          },
        },
        {
          text: 'Cancel',
          role: 'cancel',
        },
      ],
    });
    await actionSheet.present();
  }

  private prefetchRemainingPagesInBackground() {
    if (this.prefetching_pages || this.isCurrentTabFullyLoaded()) {
      return;
    }

    this.prefetching_pages = true;

    const fetchBatchParallel = () => {
      if (this.isCurrentTabFullyLoaded()) {
        this.prefetching_pages = false;
        this.cdr.detectChanges();
        return;
      }

      // Fetch 4 pages in parallel per batch (much faster than sequential 1-by-1)
      const batchPages = [0, 1, 2, 3];
      let pageIndex = 0;
      if (this.tab === 'raised_tickets') pageIndex = 0;
      else if (this.tab === 'assigned_tickets') pageIndex = 1;
      else if (this.tab === 'unassigned_tickets') pageIndex = 2;
      else if (this.tab === 'vendor_payment_tickets') pageIndex = 5;
      else {
        this.prefetching_pages = false;
        return;
      }

      const startPage = this.current_page[pageIndex];
      const requests = batchPages.map((offset) => {
        const pageNum = startPage + offset;
        if (this.tab === 'raised_tickets') {
          const params: any = { v_id: this.username, page: pageNum };
          if (this.role == '1') params.type = '0';
          if (this.raisedSearchTerm?.trim()) params.search = this.raisedSearchTerm.trim();
          return this.api.get_cw_tickets_by_raiser_id(params).pipe(catchError(() => of([])));
        } else if (this.tab === 'assigned_tickets') {
          const params: any = { r_id: this.username, page: pageNum };
          if (this.assignedSearchTerm?.trim()) params.search = this.assignedSearchTerm.trim();
          return this.api.get_cw_tickets_by_resolver_id(params).pipe(catchError(() => of([])));
        } else if (this.tab === 'unassigned_tickets') {
          const params: any = { role: this.role + '_unassigned', page: pageNum };
          if (this.unassignedSearchTerm?.trim()) params.search = this.unassignedSearchTerm.trim();
          return this.api.get_cw_tickets_by_admin_role(params).pipe(catchError(() => of([])));
        } else {
          const params: any = { page: pageNum, r_id: this.username };
          if (this.paymentSearchTerm?.trim()) params.search = this.paymentSearchTerm.trim();
          return this.api.get_payment_involved_tickets_by_raiser_id(params).pipe(catchError(() => of([])));
        }
      });

      forkJoin(requests).subscribe((results: any[]) => {
        let reachedEnd = false;
        let combined: any[] = [];

        for (const pageData of results) {
          if (!Array.isArray(pageData) || pageData.length === 0) {
            reachedEnd = true;
            break;
          }
          combined = combined.concat(pageData);
        }

        if (combined.length > 0) {
          if (this.tab === 'raised_tickets') this.raised_tickets = this.raised_tickets.concat(combined);
          else if (this.tab === 'assigned_tickets') this.tickets = this.tickets.concat(combined);
          else if (this.tab === 'unassigned_tickets') this.unassigned_tickets = this.unassigned_tickets.concat(combined);
          else if (this.tab === 'vendor_payment_tickets') this.payment_tickets = this.payment_tickets.concat(combined);
        }

        if (reachedEnd) {
          this.no_more_data[pageIndex] = true;
          this.current_page[pageIndex] = 0;
          this.prefetching_pages = false;
          this.cdr.detectChanges();
        } else {
          this.current_page[pageIndex] = startPage + batchPages.length;
          this.cdr.detectChanges();
          fetchBatchParallel();
        }
      });
    };

    fetchBatchParallel();
  }





  onMainFromDateChange(ev: any) {
    const val = ev?.detail?.value;
    const picked = Array.isArray(val) ? val[0] : val;
    if (picked) {
      this.selectedFromDate = String(picked).split('T')[0];
    }
    this.onMainTabDateChange();
  }

  onMainToDateChange(ev: any) {
    const val = ev?.detail?.value;
    const picked = Array.isArray(val) ? val[0] : val;
    if (picked) {
      this.selectedToDate = String(picked).split('T')[0];
    }
    this.onMainTabDateChange();
  }

  onMainTabDateChange() {
    if (!this.isCurrentTabFullyLoaded()) {
      this.prefetchRemainingPagesInBackground();
    }
    this.cdr.detectChanges();
  }

  get hasActiveFilters(): boolean {
    return (
      this.selectedDistrictFilter !== 'all' ||
      this.selectedTalukFilter !== 'all' ||
      this.selectedIssueTypeFilter !== 'all' ||
      this.selectedRaiserFilter !== 'all' ||
      !!this.selectedFromDate ||
      !!this.selectedToDate
    );
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.selectedDistrictFilter !== 'all') count++;
    if (this.selectedTalukFilter !== 'all') count++;
    if (this.selectedIssueTypeFilter !== 'all') count++;
    if (this.selectedRaiserFilter !== 'all') count++;
    if (this.selectedFromDate || this.selectedToDate) count++;
    return count;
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
      // 1. District Filter
      if (
        this.selectedDistrictFilter !== 'all' &&
        (ticket.district || '').trim().toLowerCase() !==
        this.selectedDistrictFilter.toLowerCase()
      ) {
        return false;
      }

      // 2. Taluk Filter
      if (
        this.selectedTalukFilter !== 'all' &&
        (ticket.taluk || '').trim().toLowerCase() !==
        this.selectedTalukFilter.toLowerCase()
      ) {
        return false;
      }

      // 3. Issue Type (difficulty) Filter
      if (
        this.selectedIssueTypeFilter !== 'all' &&
        (ticket.difficulty || '').trim().toLowerCase() !==
        this.selectedIssueTypeFilter.toLowerCase()
      ) {
        return false;
      }

      // 4. Raiser Name Filter
      const raiser = (ticket.raiser_name || ticket.ticket_owner || '').trim().toLowerCase();
      if (
        this.selectedRaiserFilter !== 'all' &&
        raiser !== this.selectedRaiserFilter.toLowerCase()
      ) {
        return false;
      }

      // 5. Date-wise Filter (Matches Ticket Raised date only & excludes closed tickets)
      if (fromStr || toStr) {
        const threads = Array.isArray(ticket.threads) ? ticket.threads : [];
        const lastThread = threads.length > 0 ? threads[threads.length - 1] : null;
        if (Number(lastThread?.status) === 100 || Number(ticket.ticket_status) === 100) {
          return false;
        }

        const raisedThread =
          threads.find((th: any) => Number(th?.status) === 0) || threads[0];

        const raisedDateStr = this.normalizeDateOnly(raisedThread?.date || ticket.timestamp);

        if (!raisedDateStr) return false;
        if (fromStr && raisedDateStr < fromStr) return false;
        if (toStr && raisedDateStr > toStr) return false;
      }

      return true;
    });



    return this.sortTicketsList(filtered);
  }

  resetFilters() {
    this.selectedDistrictFilter = 'all';
    this.selectedTalukFilter = 'all';
    this.selectedIssueTypeFilter = 'all';
    this.selectedRaiserFilter = 'all';
    this.selectedFromDate = null;
    this.selectedToDate = null;
    this.cdr.detectChanges();
  }

  private normalizeDateOnly(value: any): string | null {
    if (!value) return null;
    if (Array.isArray(value)) value = value[0];
    const str = String(value).trim();
    if (!str) return null;

    // Matches "2026-10-13", "2026-10-13T17:17:00+05:30", or "2026-10-13 17:17:00"
    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    }

    // Matches "13-10-2026" or "13/10/2026"
    const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    }

    const parsed = moment(str);
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : null;
  }
  get isInfiniteScrollDisabled(): boolean {
    switch (this.tab) {
      case 'raised_tickets':
        return this.no_more_data[0] || this.loading_raised_tickets;
      case 'assigned_tickets':
        return this.no_more_data[1] || this.loading_tickets;
      case 'unassigned_tickets':
        return this.no_more_data[2] || this.loading_unassigned_tickets;
      case 'others':
        return this.no_more_data[2] || this.loading_all_tickets;
      case 'vendor_payment_tickets':
        return this.no_more_data[5] || this.loading_payment_tickets;
      case 'raised_dm_tickets':
        return this.no_more_data[6] || this.loading_dm_raised_tickets;
      case 'escalated_tickets':
        return this.no_more_esc || this.loading_escalated_tickets;
      case 'others_admin':
        if (this.tab2 === 'district') {
          return this.no_more_data[4] || this.loading_overall_tickets;
        }
        return this.no_more_data[3] || this.loading_hq_tickets;

      default:
        return true;
    }
  }

  loadMore(event: any) {
    switch (this.tab) {
      case 'raised_tickets':
        this.getRaisedTickets(event);
        return;
      case 'assigned_tickets':
        this.getTickets(event);
        return;
      case 'unassigned_tickets':
        this.getunassignedTickets(event);
        return;
      case 'others':
        this.getAllTickets(event);
        return;
      case 'vendor_payment_tickets':
        this.getPaymentTickets(event);
        return;
      case 'raised_dm_tickets':
        this.getRaised_DM_Tickets(event);
        return;
      case 'escalated_tickets':
        this.getEscalatedTickets(event);
        return;
      case 'others_admin':
        if (this.tab2 === 'district') {
          if (this.districtId) {
            this.getOverallTickets(event, this.districtId);
          } else {
            this.clearEvent(event);
          }
        } else {
          this.getAdminAllTickets(event);
        }
        return;
    }
  }





  // fetchSearchResults(keyword: string) {
  //   if (!this.districtId) {
  //     this.districtId = '2';
  //     this.districtName = 'Chennai';
  //   }

  //   const cleanKeyword = String(keyword).trim();
  //   if (!cleanKeyword) {
  //     this.resetSearch();
  //     return;
  //   }

  //   const requestId = ++this.districtSearchRequestId;
  //   this.loading_overall_tickets = true;
  //   this.overall_tickets = [];
  //   this.no_more_data[4] = false;
  //   this.current_page[4] = 1;
  //   this.cdr.detectChanges();


  //   this.fetchRemainingDistrictPages().then(() => {
  //     if (requestId !== this.districtSearchRequestId) return;
  //     this.loading_overall_tickets = false;
  //     this.cdr.detectChanges();
  //   });
  // }

  fetchSearchResults(keyword: string) {
    if (!this.districtId) {
      this.districtId = '2';
      this.districtName = 'Chennai';
    }

    const cleanKeyword = String(keyword).trim();
    if (!cleanKeyword) {
      this.resetSearch();
      return;
    }

    this.searchTerm = cleanKeyword;
    this.districtSearchRequestId++;
    this.loading_overall_tickets = true;
    this.overall_tickets = [];
    this.no_more_data[4] = false;
    this.current_page[4] = 1;
    this.cdr.detectChanges();

    this.getOverallTickets(null, this.districtId);
  }



  get showMainCwtPrefix(): boolean {
    const q = (this.activeSearchTerm || '').trim();
    return !q || /^\d+$/.test(q);
  }
  // openFilterModal() {
  //   this.filterModalOpen = true;
  //   if (!this.isCurrentTabFullyLoaded()) {
  //     this.prefetchRemainingPagesInBackground();
  //   }
  // }


  openFilterModal() {
    this.filterModalOpen = true;
  }

  get hasMoreSelectorOptions(): boolean {
    return (
      this.optionDisplayLimit < this.filteredSelectorOptions.length ||
      !this.isCurrentTabFullyLoaded()
    );
  }

  openPaginatedOptionSelector(
    event: any,
    type: 'taluk' | 'difficulty',
    title: string
  ) {
    this.optionPopoverEvent = event;
    this.optionSelectorType = type;
    this.optionSelectorTitle = title;
    this.optionSelectorSearch = '';
    this.optionDisplayLimit = 15;
    this.optionSelectorOpen = true;
  }

  loadMoreSelectorOptions(event: any) {
    this.optionDisplayLimit += 15;

    // Fetch ONLY ONE next API page when user actually scrolls to the bottom of the popover
    if (
      this.optionDisplayLimit >= this.filteredSelectorOptions.length &&
      !this.isCurrentTabFullyLoaded()
    ) {
      this.loadMore(event);
    } else {
      this.clearEvent(event);
    }
    this.cdr.detectChanges();
  }

  onOptionSearchChange() {
    this.optionDisplayLimit = 15;
    if (
      this.filteredSelectorOptions.length === 0 &&
      !this.isCurrentTabFullyLoaded()
    ) {
      this.loadMore(null);
    }
  }

  get filteredSelectorOptions(): string[] {
    const allOptions = this.getUniqueOptions(this.optionSelectorType);
    const query = this.optionSelectorSearch.trim().toLowerCase();
    if (!query) return allOptions;
    return allOptions.filter((opt) => opt.toLowerCase().includes(query));
  }

  get visibleSelectorOptions(): string[] {
    return this.filteredSelectorOptions.slice(0, this.optionDisplayLimit);
  }



  selectPaginatedOption(value: string) {
    if (this.optionSelectorType === 'taluk') {
      this.selectedTalukFilter = value;
    } else if (this.optionSelectorType === 'difficulty') {
      this.selectedIssueTypeFilter = value;
    }
    this.optionSelectorOpen = false;
    this.cdr.detectChanges();
  }



  // Consistent time-based sort helper (by ticket opened time)
  private sortTicketsList(list: any[]): any[] {
    return [...list].sort((a, b) => {
      if (this.sortOrder === 'newest' || this.sortOrder === 'oldest') {
        const timeA = this.getTicketRaisedTime(a);
        const timeB = this.getTicketRaisedTime(b);
        return this.sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
      }
      if (this.sortOrder === 'id_desc') {
        return Number(b.id) - Number(a.id);
      }
      if (this.sortOrder === 'id_asc') {
        return Number(a.id) - Number(b.id);
      }
      return 0;
    });
  }




  private getTicketRaisedTime(ticket: any): number {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const raisedThread =
      threads.find((th: any) => Number(th?.status) === 0) || threads[0];

    if (raisedThread?.date) {
      const datePart = this.normalizeDateOnly(raisedThread.date);
      const rawTime = raisedThread.time ? String(raisedThread.time).trim() : '00:00:00';
      const timePart = /^\d:\d{2}/.test(rawTime) ? '0' + rawTime : rawTime;

      if (datePart) {
        const parsed = new Date(`${datePart}T${timePart}`).getTime();
        if (!isNaN(parsed)) return parsed;
      }
    }

    return ticket?.timestamp
      ? new Date(String(ticket.timestamp).replace(' ', 'T')).getTime()
      : 0;
  }

  // Returns hours elapsed since ticket was opened (status === 0)
  getElapsedHours(ticket: any): number {
    const openedTime = this.getTicketRaisedTime(ticket);
    if (!openedTime) return 0;
    const diffMs = Date.now() - openedTime;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  }

  // Human-readable elapsed label (e.g., "5h ago", "2d 4h ago", or "Closed")
  // getElapsedLabel(ticket: any): string {
  //   const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
  //   const lastThread = threads.length > 0 ? threads[threads.length - 1] : null;
  //   if (Number(lastThread?.status) === 100 || Number(ticket?.ticket_status) === 100) {
  //     return 'Closed';
  //   }

  //   const hours = this.getElapsedHours(ticket);
  //   if (hours < 1) return 'Just now';
  //   if (hours < 24) return `${hours}h ago`;
  //   const days = Math.floor(hours / 24);
  //   const remHours = hours % 24;
  //   return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`;
  // }

  // 3-Day (72h) Resolution Expiry Colour Coding:
  // Closed -> Grey | < 48h (Days 1–2) -> Green | 48h–72h (Day 3, nearing expiry) -> Amber | >= 72h (Expired) -> Red
  // getTicketAgeClass(ticket: any): string {
  //   const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
  //   const lastThread = threads.length > 0 ? threads[threads.length - 1] : null;
  //   if (Number(lastThread?.status) === 100 || Number(ticket?.ticket_status) === 100) {
  //     return 'age-closed';
  //   }

  //   const hours = this.getElapsedHours(ticket);
  //   if (hours >= 72) return 'age-critical'; // Expired (> 3 days) -> Red
  //   if (hours >= 48) return 'age-warning';  // Day 3 (48h–72h, nearing expiry) -> Orange/Amber
  //   return 'age-fresh';                     // Days 1–2 (< 48h) -> Green
  // }

  // Returns small status indicator: New (< 24h) | Ongoing (24h–72h) | Expired (>= 72h) | Closed
  // getTicketLifecycleLabel(ticket: any): string {
  //   const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
  //   const lastThread = threads.length > 0 ? threads[threads.length - 1] : null;
  //   if (Number(lastThread?.status) === 100 || Number(ticket?.ticket_status) === 100) {
  //     return 'Closed';
  //   }

  //   const hours = this.getElapsedHours(ticket);
  //   if (hours >= 72) return 'Expired';
  //   if (hours >= 24) return 'Ongoing';
  //   return 'New';
  // }



  getRaised_DM_Tickets(event: any) {
    if (this.no_more_data[6]) {
      this.clearEvent(event);
      return;
    }
    if (this.isFetching[6]) {
      return;
    }

    this.isFetching[6] = true;
    if (this.current_page[6] === 1) {
      this.loading_dm_raised_tickets = true;
    }

    const requestId = this.dmRaisedSearchRequestId;
    const keyword = this.formatSearchParam(this.dmRaisedSearchTerm);

    const params: any = {
      reported_by: this.username || localStorage.getItem('username') || '',
    };

    if (keyword) {
      params.search = keyword;
    }

    this.dmRaisedSearchSub = this.api
      .search_DM_arg_complaintsRaised(params)
      .subscribe({
        next: (res: any) => {
          this.isFetching[6] = false;
          if (requestId !== this.dmRaisedSearchRequestId) {
            this.clearEvent(event);
            return;
          }

          const data = Array.isArray(res)
            ? res
            : Array.isArray(res?.data)
              ? res.data
              : [];

          // Replace list on first load / search since this endpoint doesn't paginate by page
          this.dm_raised_tickets = data;
          this.no_more_data[6] = true;
          this.loading_dm_raised_tickets = false;
          this.clearEvent(event);
        },
        error: (err) => {
          this.isFetching[6] = false;
          if (requestId === this.dmRaisedSearchRequestId) {
            this.loading_dm_raised_tickets = false;
          }
          console.error('ARG complaints fetch error:', err);
          this.clearEvent(event);
        },
      });
  }

  filter_DM_RaisedTickets(ev: any) {
    if (this.dmRaisedSearchSub) {
      this.dmRaisedSearchSub.unsubscribe();
    }
    this.dmRaisedSearchTerm = ev.detail.value || '';
    this.dmRaisedSearchRequestId++;
    this.current_page[6] = 1;
    this.no_more_data[6] = false;
    this.isFetching[6] = false;
    this.dm_raised_tickets = [];
    this.loading_dm_raised_tickets = true;

    this.getRaised_DM_Tickets(null);
  }



  markDmRaisedComplaintsAsReadstatusupdate(list: any[]) {
    if (!Array.isArray(list)) return;

    list.forEach((item) => {
      if (Number(item?.view_status) === 0 && item?.c_id) {
        item.view_status = 1; // Update locally so it won't re-trigger
        this.api
          .update_arg_complaints_view_status({
            c_id: item['c_id'],
            status: '1',
          })
          .subscribe({
            next: (res) => console.log('Read status updated for', item['c_id'], res),
            error: (err) => console.error('Failed to update status for', item['c_id'], err),
          });
      }
    });
  }




  private formatSearchParam(rawQuery: string): string {
    const q = (rawQuery || '').trim();
    if (!q) return '';

    // If on DM Raised Tickets tab, prepend ARGCMP for numeric searches
    if (this.tab === 'raised_dm_tickets') {
      if (/^\d+$/.test(q)) {
        return 'ARGCMP' + q;
      }
      return q;
    }

    // All other tabs use CWT prefix
    if (/^\d+$/.test(q)) {
      return 'CWT' + q;
    }
    return q;
  }

  private matchesStrictSearch(ticket: any, rawQuery: string): boolean {
    const query = (rawQuery || '').trim().toLowerCase();
    if (!query) return true;

    const ticketId = String(ticket?.t_id || ticket?.c_id || '').trim().toLowerCase();
    const numericId = String(ticket?.id || '').trim().toLowerCase();
    const stationCode = String(ticket?.station_code || '').trim().toLowerCase();
    const issue = String(ticket?.difficulty || ticket?.issue || '').trim().toLowerCase();

    // Handle ARGCMP ID search (DM Raised Tickets)
    if (this.tab === 'raised_dm_tickets' || query.startsWith('argcmp')) {
      if (query.startsWith('argcmp') || /^\d+$/.test(query)) {
        const strippedQuery = query.replace(/^argcmp/i, '');
        const strippedId = ticketId.replace(/^argcmp/i, '');
        return (
          ticketId === query ||
          strippedId === strippedQuery ||
          numericId === strippedQuery
        );
      }
      return stationCode.includes(query) || issue.includes(query);
    }

    // Handle CWT ID search (All other tabs)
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


  ngOnDestroy() {


    _router.unsubscribe();

    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
    if (this.paymentSearchSub) {
      this.paymentSearchSub.unsubscribe();
    }
    if (this.assignedSearchSub) {
      this.assignedSearchSub.unsubscribe();
    }



    if (_router) _router.unsubscribe();
    if (this.refreshSubscription) this.refreshSubscription.unsubscribe();
    if (this.paymentSearchSub) this.paymentSearchSub.unsubscribe();
    if (this.assignedSearchSub) this.assignedSearchSub.unsubscribe();
    if (this.unassignedSearchSub) this.unassignedSearchSub.unsubscribe();
    if (this.raisedSearchSub) this.raisedSearchSub.unsubscribe();
    if (this.dmRaisedSearchSub) this.dmRaisedSearchSub.unsubscribe();
  }


  openTicketResolverAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-resolver-action', {
      state: { ticket_id: ticketId },
    });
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

    const username = this.username || localStorage.getItem('username') || '';
    const params: any = {
      page: this.current_page_esc || 1,
      limit: 10,
    };

    if (this.role === '1') {
      params.scope = 'all';
    } else if (this.role === 'ven') {
      params.scope = 'vendor';
      params.v_id = username;
    } else if (this.role === '96') {
      params.scope = 'hq';
      params.hq_id = username;
    }

    const keyword = this.formatSearchParam(this.escalatedSearchTerm);
    if (keyword) {
      params.search = keyword;
    }

    this.api.get_escalated_tickets(params).subscribe({
      next: (res: any) => {
        this.isFetchingEsc = false;
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        const data = Array.isArray(parsed?.hq_escalated?.tickets)
          ? parsed.hq_escalated.tickets
          : Array.isArray(parsed?.tickets)
            ? parsed.tickets
            : Array.isArray(parsed)
              ? parsed
              : Array.isArray(parsed?.data)
                ? parsed.data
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
      },
      error: (err) => {
        this.isFetchingEsc = false;
        this.loading_escalated_tickets = false;
        console.error('Escalated tickets fetch error:', err);
        this.clearEvent(event);
      },
    });
  }

  filterEscalatedTickets(ev: any) {
    this.escalatedSearchTerm = ev?.detail?.value || '';
    this.current_page_esc = 1;
    this.no_more_esc = false;
    this.isFetchingEsc = false;
    this.escalated_tickets = [];
    this.loading_escalated_tickets = true;
    this.getEscalatedTickets(null);
  }

  openEscalatedTicket(ticketId: any) {
    if (this.role === '1') {
      this.router.navigateByUrl('ticket-system/ticket-resolver-action', {
        state: { ticket_id: ticketId, p_role: 'resolver' },
      });
    } else if (this.role === 'ven') {
      this.router.navigateByUrl('ticket-system/ticket-raiser-action', {
        state: { ticket_id: ticketId },
      });
    } else {
      // Role 96 (Tahsildar) stays on readonly viewer
      this.router.navigateByUrl('ticket-system/ticket-viewer', {
        state: { ticket_id: ticketId },
      });
    }
  }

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


  // isTicketClosed(ticket: any): boolean {
  //   const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
  //   const last = threads.length > 0 ? threads[threads.length - 1] : null;
  //   return (
  //     Number(last?.status) === 100 ||
  //     Number(ticket?.ticket_status) === 100 ||
  //     String(ticket?.tickets_valid_status || '').toLowerCase() === 'closed'
  //   );
  // }



  async onResolverClick(event: Event, ticket: any) {
    event.stopPropagation(); // Prevents opening ticket-raiser-action
    if (!this.canReassignResolver(ticket)) return;

    const alert = await this.alertCtrl.create({
      header: 'Reassign Resolver',
      message: `Do you want to change the resolver / reassign ticket ${ticket['t_id']} to another vendor?`,
      mode: 'ios',
      buttons: [
        { text: 'No', role: 'cancel' },
        {
          text: 'Yes',
          handler: () => {
            this.selectedReassignTicket = ticket;
            this.vendorSearchTerm = '';
            this.reassignModalOpen = true;
            this.fetchActiveVendors();
            this.cdr.detectChanges();
          },
        },
      ],
    });
    await alert.present();
  }

  fetchActiveVendors() {
    this.loadingVendors = true;
    this.activeVendors = [];
    this.api.get_active_vendors().subscribe({
      next: (res: any) => {
        this.loadingVendors = false;
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        this.activeVendors = Array.isArray(parsed?.vendors)
          ? parsed.vendors
          : Array.isArray(parsed?.data)
            ? parsed.data
            : Array.isArray(parsed)
              ? parsed
              : [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingVendors = false;
        console.error('Active vendors fetch error:', err);
        this.showToast('Failed to load active vendors', 'danger');
      },
    });
  }

  get filteredVendors(): any[] {
    const q = (this.vendorSearchTerm || '').trim().toLowerCase();
    if (!q) return this.activeVendors;
    return this.activeVendors.filter((v) => {
      const name = String(v?.full_name || '').toLowerCase();
      const user = String(v?.username || '').toLowerCase();
      const mobile = String(v?.mobile_number || '').toLowerCase();
      return name.includes(q) || user.includes(q) || mobile.includes(q);
    });
  }

  isVendorAssignedToTicketDistrict(vendor: any, ticket: any): boolean {
    const ticketDistrictId = String(ticket?.district_id || '').trim();
    if (!ticketDistrictId) return false;

    const ids: string[] = [];

    // Check districts array: [{ district_id: "100", ... }]
    if (Array.isArray(vendor?.districts)) {
      vendor.districts.forEach((d: any) => {
        if (d?.district_id != null && String(d.district_id).trim() !== '') {
          ids.push(String(d.district_id).trim());
        }
      });
    }

    // Check comma-separated dist_list: "100,200"
    if (vendor?.dist_list) {
      String(vendor.dist_list)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((id) => ids.push(id));
    }

    return ids.includes(ticketDistrictId);
  }

  async selectVendorForReassign(vendor: any) {
    if (!this.selectedReassignTicket || this.reassigningVendor) return;

    const ticket = this.selectedReassignTicket;

    if (!this.isVendorAssignedToTicketDistrict(vendor, ticket)) {
      const distLabel = ticket?.district || `District ID ${ticket?.district_id || ''}`;
      await this.showToast(
        `This field staff is not assigned to the raised ticket district (${distLabel}).`,
        'warning'
      );
      return;
    }

    const payload = {
      ticket_id: ticket['t_id'],
      new_vendor: vendor['username'],
      old_vendor: ticket['resolver'] || '',
      u_id: this.username || localStorage.getItem('username') || 'hq_master',
    };

    this.reassigningVendor = true;
    const loader = await this.loadingCtrl.create({ message: 'Reassigning ticket...' });
    await loader.present();

    this.api.reassign_ticket_vendor(payload).subscribe({
      next: async (res: any) => {
        this.reassigningVendor = false;
        await loader.dismiss();
        this.reassignModalOpen = false;
        await this.showToast(`Ticket ${ticket['t_id']} reassigned to ${vendor['full_name'] || vendor['username']}`, 'success');
        this.display(); // Refresh list
      },
      error: async (err) => {
        this.reassigningVendor = false;
        await loader.dismiss();
        console.error('Reassign vendor error:', err);
        await this.showToast('Failed to reassign ticket. Please try again.', 'danger');
      },
    });
  }

  private async showToast(message: string, color: string = 'dark') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2800,
      position: 'bottom',
      color,
    });
    await toast.present();
  }
  canReassignResolver(ticket: any): boolean {
    const role = String(this.role || localStorage.getItem('role') || '');
    return role === '1' && !this.isTicketClosed(ticket);
  }




  isTicketClosed(ticket: any): boolean {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const last = threads.length > 0 ? threads[threads.length - 1] : null;
    const status = String(ticket?.ticket_status ?? '').trim();

    return (
      status === '0' ||
      status === '100' ||
      Number(last?.status) === 100 ||
      threads.some((th: any) => Number(th?.status) === 100) ||
      String(ticket?.tickets_valid_status || '').toLowerCase() === 'closed'
    );
  }

  getElapsedLabel(ticket: any): string {
    if (this.isTicketClosed(ticket)) {
      return 'Closed';
    }

    const hours = this.getElapsedHours(ticket);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`;
  }

  getTicketAgeClass(ticket: any): string {
    if (this.isTicketClosed(ticket)) {
      return 'age-closed';
    }

    const hours = this.getElapsedHours(ticket);
    if (hours >= 72) return 'age-critical';
    if (hours >= 48) return 'age-warning';
    return 'age-fresh';
  }

  getTicketLifecycleLabel(ticket: any): string {
    if (this.isTicketClosed(ticket)) {
      return 'Closed';
    }

    const hours = this.getElapsedHours(ticket);
    if (hours >= 72) return 'Expired';
    if (hours >= 24) return 'Ongoing';
    return 'New';
  }

  findLastThread(threads: any[]) {
    if (!Array.isArray(threads) || threads.length === 0) {
      return null;
    }

    // First check if any thread has status == 100 (ticket closed)
    const closedThreads = threads.filter((thread) => Number(thread?.status) === 100);
    if (closedThreads.length > 0) {
      // Prefer a closed thread that explicitly says "ticket closed", otherwise use the latest status 100 thread
      const explicitClosed = closedThreads.find((thread) =>
        String(thread?.response || thread?.message || thread?.action || thread?.remarks || thread?.status_text || '')
          .toLowerCase()
          .includes('ticket closed')
      );
      return explicitClosed || closedThreads[closedThreads.length - 1];
    }

    // Fallback: return the latest response in the allowed statuses
    const filteredThreads = threads.filter((thread) =>
      [0, 1, 3, 50, 100].includes(Number(thread?.status))
    );
    if (filteredThreads.length > 0) {
      return filteredThreads[filteredThreads.length - 1];
    }

    return null;
  }

  getClosedThread(ticket: any) {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const closedThreads = threads.filter((th: any) => Number(th?.status) === 100);
    if (closedThreads.length === 0) {
      return null;
    }

    // Prefer a thread whose text explicitly mentions "ticket closed", otherwise return the latest status 100 thread
    const explicitClosed = closedThreads.find((th: any) =>
      String(th?.text || '').toLowerCase().includes('ticket closed')
    );
    return explicitClosed || closedThreads[closedThreads.length - 1];
  }
}