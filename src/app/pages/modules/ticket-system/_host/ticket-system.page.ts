import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

import { NavController } from '@ionic/angular';
import { ApiService } from 'src/app/providers/api.service';
var _router;
@Component({
  selector: 'app-ticket-system',
  templateUrl: './ticket-system.page.html',
  styleUrls: ['./ticket-system.page.scss'],
})
export class TicketSystemPage implements OnInit {
  _role;

  closure_count: any = [];
  action_pending_count: any = [];
  pending_complaints: any = [];
  previousUrl;
  reload = false;



  constructor(
    private navCtrl: NavController,
    private api: ApiService,
    private router: Router
  ) {
    this.customInit();
  }
  customInit() {
    this._role = localStorage.getItem('role');
    if (this._role == '1') {
      this.api
        .get_cw_tickets_open_with_closure_requests_count({
          u_id: localStorage.getItem('username'),
        })
        .subscribe((data: any) => {
          console.log('closure_count', data);
          if (data.length != 0) {
            this.closure_count = data;
          }
        });

      this.api.get_arg_complaints_count().subscribe((data: any) => {
        console.log('complaints unread count', data);
        if (data.length != 0) {
          this.pending_complaints = data;
        }
      });
    }

    if (this._role == '96') {
      // 1. Entry request count (View Action Requests badge)
      this.api
        .get_cw_tickets_with_entry_requests_count({
          u_id: localStorage.getItem('username'),
        })
        .subscribe((data: any) => {
          console.log('actions pending count', data);
          if (data.length != 0) {
            this.action_pending_count = data;
            this.action_pending_count = { count: data[0]['count'] };
          }
        });

      // 2. DM Raised complaints unread count (Raised Tickets badge)
      this.api.get_arg_complaints_DM_Raised_count().subscribe({
        next: (data: any) => {
          console.log('DM raised complaints unread count', data);
          if (data && (Array.isArray(data) ? data.length !== 0 : true)) {
            this.pending_complaints = Array.isArray(data) ? data[0] : data;
          }
        },
        error: (err) => {
          console.error('Error fetching DM raised complaints count:', err);
        },
      });
    }
  }
  ngOnInit() {
    _router = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        if (
          this.previousUrl == '/ticket-system/view-complaints' ||
          this.previousUrl == '/ticket-system/view-closures' ||
          this.previousUrl?.includes('tab=raised_dm_tickets')
        ) {
          this.customInit();
          console.log('custom init');
        }
        this.previousUrl = event.url;
      }
    });
  }

  ionViewWillEnter() {
    this.customInit();
  }
  route(url) {
    this.navCtrl.navigateForward(url);
  }
  back() {
    this.navCtrl.navigateBack('/home');
  }


  loadDmUnreadRaisedComplaintsCount() {
    this.api.get_arg_complaints_count().subscribe({
      next: (data: any) => {
        console.log('DM raised complaints unread count', data);
        if (data && (Array.isArray(data) ? data.length !== 0 : true)) {
          this.pending_complaints = Array.isArray(data) ? data[0] : data;
        }
      },
      error: (err) => {
        console.error('Error fetching unread complaints count:', err);
      },
    });
  }

  openEscalatedTickets() {
    if (this._role === '1') {
      this.route('ticket-system/view-status-admin-2?tab=escalated_tickets');
    } else if (this._role === 'ven') {
      this.route('ticket-system/view-status-vendor?tab=escalated_tickets');
    } else if (this._role === '96') {
      this.route('ticket-system/view-status-admin?tab=escalated_tickets');
    }
  }



}
