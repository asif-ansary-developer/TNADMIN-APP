import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { TicketInboxPageRoutingModule } from './ticket-inbox-routing.module';

import { TicketInboxPage } from './ticket-inbox.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TicketInboxPageRoutingModule
  ],
  declarations: [TicketInboxPage]
})
export class TicketInboxPageModule { }

