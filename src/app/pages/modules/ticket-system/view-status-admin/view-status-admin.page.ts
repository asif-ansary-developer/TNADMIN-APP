import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { ModalController, NavController } from '@ionic/angular';
import { ApiService } from 'src/app/providers/api.service';
var _router;
import * as moment from 'moment';
import { RefreshHelperService } from 'src/app/helper/refresh-helper.service';
@Component({
  selector: 'app-view-status-admin',
  templateUrl: './view-status-admin.page.html',
  styleUrls: ['../view-status-admin-2/view-status-admin-2.page.scss'],
})
export class ViewStatusAdminPage implements OnInit {
  role;
  username;
  rr;
  _router;
  public tickets: any = [];
  public all_tickets: any = [];
  public raised_tickets: any = [];
  public unassigned_tickets: any = [];
  loading_tickets = true;
  loading_all_tickets = true;
  loading_unassigned_tickets = true;
  loading_raised_tickets = true;
  no_more_data = [];
  tab = 'assigned';
  previousUrl;
  reload = true;

  isFetching = [false, false, false, false];
  all_tickets_raw: any[] = [];
  displayLimit = 10; // Show 10 tickets first
  current_page = [1, 1, 1, 1];


  escalated_tickets: any[] = [];
  current_page_esc: number = 1;
  no_more_esc: boolean = false;
  loading_escalated_tickets: boolean = false;
  escalatedSearchTerm: string = '';
  isFetchingEsc: boolean = false;


  _moment;
  refreshSubscription;
  constructor(
    private router: Router,
    private nav: NavController,
    private http: HttpClient,
    private api: ApiService,
    private cdr: ChangeDetectorRef,
    private actRoute: ActivatedRoute,
    private refreshHelper: RefreshHelperService
  ) {
    this._moment = moment;
    this.role = localStorage.getItem('role');
    this.rr = localStorage.getItem('_role');
    this.username = localStorage.getItem('username');
    if (this.role == '1') {
      this.current_page = [1, 1, 1, 1];
    }
  }
  // 0-raise
  // 1-assigned
  // 2-yet to be addressed
  // 3-being addressed
  // 4-being addressed

  ngOnDestroy() {
    _router.unsubscribe();
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }



  ngOnInit() {
    this.actRoute.queryParams.subscribe((params) => {
      this.tab = params['tab'];
    });

    _router = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        if (
          this.previousUrl == '/ticket-system/ticket-viewer' ||
          this.previousUrl == '/ticket-system/ticket-viewer'
        ) {
          this.reload = false;
        }
        this.previousUrl = event.url;
      }
    });
    // this.refreshSubscription = this.refreshHelper
    //   .refresh()
    //   .subscribe((needRefresh) => {
    //     if (needRefresh) {
    //       this.display();
    //       this.refreshHelper.needPageRefresh.next(false);
    //     }
    //   });
  }
  closeModal() {
    this.router.navigateByUrl('/ticket-system');
  }

  openTicketResolverAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-viewer', {
      state: { ticket_id: ticketId },
    });
  }

  openTicketRaiserAction(ticketId) {
    this.router.navigateByUrl('ticket-system/ticket-viewer', {
      state: { ticket_id: ticketId },
    });
  }

  // ionViewDidEnter() {
  //   // if (this.reload) this.display();
  //   this.display();
  // }

  ionViewWillEnter() {
    this.display();
  }


  display() {
    this.loading_tickets = true;
    this.loading_all_tickets = true;
    this.loading_raised_tickets = true;
    this.loading_unassigned_tickets = true;
    this.raised_tickets = [];
    this.raised_tickets = [];
    this.all_tickets = [];
    this.all_tickets_raw = [];
    this.tickets = [];
    this.unassigned_tickets = [];

    this.displayLimit = 10;
    this.no_more_data = [false, false, false, false];
    this.isFetching = [false, false, false, false];
    this.current_page = [1, 1, 1, 1];

    this.loading_escalated_tickets = true;
    this.escalated_tickets = [];
    this.current_page_esc = 1;
    this.no_more_esc = false;

    this.loadMore(null);
  }

  doRefresh(event) {
    this.display();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }

  getTickets(event) {
    if (this.no_more_data[1]) {
      this.clearEvent(event);
      return;
    }

    let params = {
      r_id: this.username,
      page: this.current_page[1],
    };

    this.api.get_cw_tickets_by_resolver_id(params).subscribe((data: any) => {
      if (data.length === 0 && !this.loading_tickets) {
        this.no_more_data[1] = true;
        this.clearEvent(event);
        return;
      }

      this.tickets = this.tickets.concat(data);
      this.loading_tickets = false;
      console.log('tickets are..', this.tickets);

      this.current_page[1]++;

      this.clearEvent(event);
      // this.currentPage++;
      // console.log(this.currentPage);
      // this.loadingData = false;
      // if (this.tickets.length != 0) {
      //   this.tickets = this.tickets.concat(data);
      // } else this.tickets = data;
      // console.log('tickets are..', this.tickets);
    });
  }

  // getAllTickets(event) {
  //   if (this.no_more_data[2]) {
  //     this.clearEvent(event);
  //     return;
  //   }
  //   let params = {
  //     r_id: this.username,
  //     page: this.current_page[2],
  //   };

  //   this.api
  //     .get_all_cw_tickets_by_resolver_id(params)
  //     .subscribe((data: any) => {
  //       if (data.length === 0 && !this.all_tickets) {
  //         this.no_more_data[2] = true;
  //         this.clearEvent(event);
  //         return;
  //       }
  //       this.all_tickets = this.all_tickets.concat(data);
  //       this.loading_all_tickets = false;
  //       console.log('all tickets are..', this.all_tickets);
  //       this.current_page[2]++;
  //       this.clearEvent(event);
  //     });
  // }

  getAdminAllTickets(event) {
    if (this.no_more_data[2]) {
      this.clearEvent(event);
      return;
    }
    let params = {
      r_id: this.username,
      page: this.current_page[2],
    };

    this.api.get_other_cw_tickets_by_admin(params).subscribe((data: any) => {
      if (data.length === 0 && !this.all_tickets) {
        this.no_more_data[2] = true;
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

  getRaisedTickets(event) {
    if (this.no_more_data[0]) {
      this.clearEvent(event);
      return;
    }

    let params = {
      v_id: this.username,
      page: this.current_page[0],
    };

    this.api.get_cw_tickets_by_raiser_id(params).subscribe((data: any) => {
      if (data.length === 0 && !this.loading_raised_tickets) {
        this.no_more_data[0] = true;
        this.clearEvent(event);
        return;
      }

      this.raised_tickets = this.raised_tickets.concat(data);
      this.loading_raised_tickets = false;
      console.log('raised_tickets are..', this.raised_tickets);
      this.current_page[0]++;
      this.clearEvent(event);
    });
  }

  getunassignedTickets(event) {
    if (this.no_more_data[3]) {
      this.clearEvent(event);
      return;
    }

    let params = {
      role: this.role + '_unassigned',
      page: this.current_page[3],
    };

    this.api.get_cw_tickets_by_admin_role(params).subscribe((data: any) => {
      if (data.length === 0 && !this.loading_unassigned_tickets) {
        this.no_more_data[3] = true;
        this.clearEvent(event);
        return;
      }

      this.unassigned_tickets = this.unassigned_tickets.concat(data);
      this.loading_unassigned_tickets = false;
      console.log('unassigned tickets are..', this.unassigned_tickets);
      this.current_page[3]++;
      this.clearEvent(event);
    });
  }

  loadMore(event) {
    switch (this.tab) {
      case 'my':
        this.getRaisedTickets(event);
        return;
      case 'assigned':
        this.getTickets(event);
        return;
      case 'unassigned':
        this.getunassignedTickets(event);
        return;
      case 'escalated_tickets':
        this.getEscalatedTickets(event);
        return;
      case 'others':
        if (this.role != 1) this.getAllDistrictTickets(event);
        else this.getAdminAllTickets(event);
        return;
    }
  }



  findLastThread(threads) {
    if (threads) {
      const filteredThreads = threads.filter((thread) =>
        [0, 1, 3, 50, 100].includes(thread.status)
      );
      if (filteredThreads.length > 0) {
        return filteredThreads[filteredThreads.length - 1];
      }
    }
    return null;
  }


  trackByTicketId(index: number, ticket: any) {
    return ticket?.t_id || index;
  }

  getAllDistrictTickets(event: any) {
    if (this.no_more_data[2] || this.isFetching[2]) {
      this.clearEvent(event);
      return;
    }

    this.isFetching[2] = true;
    const params = {
      d_id: localStorage.getItem('district_id'),
      page: this.current_page[2],
    };

    this.api.get_cw_tickets_districtwise(params).subscribe({
      next: (data: any) => {
        this.isFetching[2] = false;
        if (!Array.isArray(data) || data.length === 0) {
          this.no_more_data[2] = true;
          this.loading_all_tickets = false;
          this.clearEvent(event);
          return;
        }

        this.all_tickets = this.all_tickets.concat(data);
        this.loading_all_tickets = false;
        this.current_page[2]++;
        this.clearEvent(event);
      },
      error: (err) => {
        this.isFetching[2] = false;
        this.loading_all_tickets = false;
        console.error('Error loading district tickets:', err);
        this.clearEvent(event);
      },
    });
  }
  get isInfiniteScrollDisabled(): boolean {
    switch (this.tab) {
      case 'my':
        return !!this.no_more_data[0] || this.loading_raised_tickets;
      case 'assigned':
        return !!this.no_more_data[1] || this.loading_tickets;
      case 'escalated_tickets':
        return !!this.no_more_esc || this.loading_escalated_tickets;
      case 'others':
        return (
          (!!this.no_more_data[2] && this.all_tickets.length >= this.all_tickets_raw.length) ||
          this.loading_all_tickets
        );
      case 'unassigned':
        return !!this.no_more_data[3] || this.loading_unassigned_tickets;
      default:
        return true;
    }
  }

  clearEvent(event: any) {
    this.cdr.detectChanges();
    if (event && event.target) {
      event.target.complete();
    }
  }


  private isTicketClosed(ticket: any): boolean {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const lastThread = threads.length > 0 ? threads[threads.length - 1] : null;
    return (
      Number(lastThread?.status) === 100 ||
      Number(ticket?.ticket_status) === 100 ||
      String(ticket?.tickets_valid_status || '').toLowerCase() === 'closed'
    );
  }

  private getTicketRaisedTime(ticket: any): number {
    const threads = Array.isArray(ticket?.threads) ? ticket.threads : [];
    const raisedThread =
      threads.find((th: any) => Number(th?.status) === 0) || threads[0];

    if (raisedThread?.date) {
      const datePart = String(raisedThread.date).trim();
      const rawTime = raisedThread.time ? String(raisedThread.time).trim() : '00:00:00';
      const timePart = /^\d:\d{2}/.test(rawTime) ? '0' + rawTime : rawTime;
      const parsed = new Date(`${datePart}T${timePart}`).getTime();
      if (!isNaN(parsed)) return parsed;
    }

    return ticket?.timestamp
      ? new Date(String(ticket.timestamp).replace(' ', 'T')).getTime()
      : 0;
  }

  getElapsedHours(ticket: any): number {
    const openedTime = this.getTicketRaisedTime(ticket);
    if (!openedTime) return 0;
    const diffMs = Date.now() - openedTime;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  }

  getElapsedLabel(ticket: any): string {
    if (this.isTicketClosed(ticket)) return 'Closed';

    const hours = this.getElapsedHours(ticket);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`;
  }

  // Background + border + capsule colour class
  getTicketAgeClass(ticket: any): string {
    if (this.isTicketClosed(ticket)) return 'age-closed';

    const hours = this.getElapsedHours(ticket);
    if (hours > 72) return 'age-critical'; // > 3 days -> Expired (Red)
    if (hours > 24) return 'age-warning';  // > 24h & <= 72h -> Pending (Amber)
    return 'age-fresh';                    // <= 24h -> New (Green)
  }

  // Capsule label
  getTicketLifecycleLabel(ticket: any): string {
    if (this.isTicketClosed(ticket)) return 'Closed';

    const hours = this.getElapsedHours(ticket);
    if (hours > 72) return 'Expired';
    if (hours > 24) return 'Pending';
    return 'New';
  }

  getEscalatedTickets(event?: any) {
    if (this.no_more_esc || this.isFetchingEsc) {
      this.clearEvent(event);
      return;
    }

    this.isFetchingEsc = true;
    const username = this.username || localStorage.getItem('username') || '';
    const params: any = {
      u_id: username,
      page: this.current_page_esc || 1,
      limit: 10,
    };

    this.api.get_escalated_ticketsDM_Side(params).subscribe({
      next: (res: any) => {
        this.isFetchingEsc = false;
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        const data = Array.isArray(parsed?.hq_escalated?.tickets)
          ? parsed.hq_escalated.tickets
          : Array.isArray(parsed?.tickets)
            ? parsed.tickets
            : Array.isArray(parsed?.data)
              ? parsed.data
              : Array.isArray(parsed)
                ? parsed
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
}
