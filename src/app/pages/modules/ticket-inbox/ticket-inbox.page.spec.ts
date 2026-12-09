import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketInboxPage } from './ticket-inbox.page';

describe('TicketInboxPage', () => {
  let component: TicketInboxPage;
  let fixture: ComponentFixture<TicketInboxPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TicketInboxPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
