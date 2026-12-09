import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { TicketInboxPage } from './ticket-inbox.page';

const routes: Routes = [
  {
    path: '',
    component: TicketInboxPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TicketInboxPageRoutingModule {}
