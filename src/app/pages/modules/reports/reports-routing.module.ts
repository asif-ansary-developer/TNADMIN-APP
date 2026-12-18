import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { ReportsLogsComponent } from './reports.page';



const routes: Routes = [
  {
    path: '',
    component: ReportsLogsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})






export class ReportsPageRoutingModule { }
