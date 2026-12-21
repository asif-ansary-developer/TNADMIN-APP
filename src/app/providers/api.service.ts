import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

let headers = new HttpHeaders({
  'Access-Control-Allow-Origin': 'https://tnsmart.tnsdma.rimes.int/',
  origin: 'https://tnsmart.tnsdma.rimes.int/',
});

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  constructor(private http: HttpClient) { }

  // Global Base URLs
  readonly base_url = 'https://tnsmart.tnsdma.rimes.int/api/mobile/';
  readonly base_url2 = 'https://tnsmart.tnsdma.rimes.int/';

  /*************************
   * USER APIs
   *************************/

  get_all_district() {
    return this.http.get(`${this.base_url}Api_user/district_get`);
  }

  check_login_token(param: any) {
    return this.http.get(
      `${this.base_url}Api_user/check_user_token_get?user_token=${param.token}`
    );
  }

  /*************************
   * ADMIN APIs
   *************************/

  checkIdentifier(param: any) {
    return this.http.get(
      `${this.base_url}api_admin/check_identifier_get?phone=${param.phone}&password=${param.password}`
    );
  }

  resetIdentifier(param: any) {
    return this.http.get(
      `${this.base_url}api_admin/device_identifer_reset_initate_get?phone=${param.phone}`
    );
  }

  districts_by_username_get(param: any) {
    return this.http.get(
      `${this.base_url}api_admin/districts_by_username_get?id=${param.id}`
    );
  }

  stations_by_district_get(param: any) {
    return this.http.get(
      `${this.base_url}api_vendor/stations_by_district_get?id=${param.id}`
    );
  }

  stations_by_district_taluk_get(param: any) {
    return this.http.get(
      `${this.base_url}api_vendor/stations_by_taluk_get?id=${param.id}&tname=${param.name}`
    );
  }

  get_vendor_maintenance_menus() {
    return this.http.get(
      `${this.base_url}api_vendor/vendor_maintenance_menus_get`
    );
  }

  // get taluk details by district id
  get_taluks_by_district_code(params: any) {
    return this.http.get(
      `${this.base_url}api_vendor/taluks_by_district_code_get?id=${params.id}`
    );
  }

  get_arg_stations(param?: any) {
    const query = param?.fetch ? `?fetch=${param.fetch}` : '';
    return this.http.get(`${this.base_url}Api_admin/arg_stations_get${query}`);
  }

  get_arg_stations_by_resolver_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/arg_stations_by_resolver_id_get?r_id=${param.id}&fetch=${param.fetch}`
    );
  }

  // get all cw tickets
  get_all_cw_tickets() {
    return this.http.get(`${this.base_url}Api_admin/all_cw_tickets_get`);
  }

  // get all cw tickets district wise using resolver_id
  get_all_cw_tickets_by_resolver_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/all_cw_tickets_by_resolver_id_get?page=${param.page}&r_id=${param.r_id}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  // get other admin cw tickets
  get_other_cw_tickets_by_admin(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_other_hq_tickets_get?page=${param.page}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  // get cw tickets by district id
  get_cw_tickets_by_district_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/get_cw_tickets_by_district_id?page=${param.page}&d_id=${param.d_id}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  // get raised cw tickets by resolver_id
  get_cw_tickets_raised_by_resolver_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_raised_by_resolver_id_get?r_id=${param.r_id}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  get_cw_tickets_by_raiser_id(param: any) {
    let httpParams = new HttpParams()
      .set('page', param.page ?? '')
      .set('v_id', param.v_id ?? '');

    if (param['type']) {
      httpParams = httpParams.set('type', param.type);
    }
    if (param.search) {
      httpParams = httpParams.set('search', param.search);
    }
    if (param.t_id) {
      httpParams = httpParams.set('t_id', param.t_id);
    }
    if (param.station_code) {
      httpParams = httpParams.set('station_code', param.station_code);
    }
    if (param.issue) {
      httpParams = httpParams.set('issue', param.issue);
    }
    if (param.from) {
      httpParams = httpParams.set('from', param.from);
    }
    if (param.to) {
      httpParams = httpParams.set('to', param.to);
    }
    if (param.order) {
      httpParams = httpParams.set('order', param.order);
    }
    if (param.order_by) {
      httpParams = httpParams.set('order_by', param.order_by);
    }

    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_by_raiser_id_get`,
      { params: httpParams }
    );
  }

  // get cw tickets by resolver role admin 1
  get_cw_tickets_by_hq_resolver_role(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_by_hq_role_get?page=${param.page ?? ''}&role=${param.role ?? ''}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  get_cw_tickets_districtwise(param: any) {
    let query = `page=${param.page ?? ''}&d_id=${param.d_id ?? ''}`;

    if (param.type) query += `&type=${encodeURIComponent(param.type)}`;
    if (param.search) query += `&search=${encodeURIComponent(param.search)}`;
    if (param.t_id) query += `&t_id=${encodeURIComponent(param.t_id)}`;
    if (param.station_code) query += `&station_code=${encodeURIComponent(param.station_code)}`;
    if (param.issue) query += `&issue=${encodeURIComponent(param.issue)}`;

    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_districtwise_get?${query}`
    );
  }

  // get cw tickets by resolver role ven
  get_cw_tickets_districtwise_ven(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_districtwise_get?resolver=Vendor&page=${param.page ?? ''}&d_id=${param.d_id ?? ''}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  // get all cw tickets by vendors
  get_all_cw_tickets_by_vendors(param: any) {
    const url =
      `${this.base_url}Api_admin/all_cw_tickets_by_vendors_get?tag=Vendor&page=${param.page ?? ''}` +
      (param['type'] ? '&type=' + param.status : '') +
      (param['status'] ? '&status=' + param.status : '');
    return this.http.get(url);
  }

  // get cw tickets by vendor role
  get_cw_tickets_by_resolver_role(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_by_resolver_role_get?role=${param.role}&page=${param.page}&v_id=${param.v_id}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  get_cw_tickets_by_admin_role(param: any) {
    let httpParams = new HttpParams()
      .set('page', param.page ?? '')
      .set('role', param.role ?? '');

    if (param.search) httpParams = httpParams.set('search', param.search);
    if (param.t_id) httpParams = httpParams.set('t_id', param.t_id);
    if (param.station_code) httpParams = httpParams.set('station_code', param.station_code);
    if (param.issue) httpParams = httpParams.set('issue', param.issue);
    if (param.from) httpParams = httpParams.set('from', param.from);
    if (param.to) httpParams = httpParams.set('to', param.to);
    if (param.order) httpParams = httpParams.set('order', param.order);
    if (param.order_by) httpParams = httpParams.set('order_by', param.order_by);

    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_by_resolver_role_get`,
      { params: httpParams }
    );
  }

  // get cw ticket by ticket id
  get_cw_ticket_by_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_ticket_by_id_get?t_id=${param.t_id}`
    );
  }

  // get cw tickets by ticket id search
  get_cw_tickets_by_id_search(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/tickets_by_id_search_get?t_id=${param.t_id}` +
      (param['d_id'] ? '&d_id=' + param['d_id'] : '') +
      (param['page'] ? '&page=' + param['page'] : '') +
      (param['type'] ? '&type=' + param['type'] : '') +
      (param['role'] ? '&role=' + param['role'] : '') +
      (param['search'] ? '&search=' + param['search'] : '') +
      (param['station_code'] ? '&station_code=' + param['station_code'] : '') +
      (param['issue'] ? '&issue=' + param['issue'] : '') +
      (param['from'] ? '&from=' + param['from'] : '') +
      (param['to'] ? '&to=' + param['to'] : '') +
      (param['order'] ? '&order=' + param['order'] : '') +
      (param['order_by'] ? '&order_by=' + param['order_by'] : '')
    );
  }

  // get cw ticket actions by ticket id
  get_cw_ticket_actions_by_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_ticket_actions_by_id_get?t_id=${param.t_id}`
    );
  }

  get_cw_tickets_by_resolver_id(param: any) {
    let httpParams = new HttpParams()
      .set('page', param.page ?? '')
      .set('r_id', param.r_id ?? '');

    if (param['type']) httpParams = httpParams.set('type', param.type);
    if (param.search) httpParams = httpParams.set('search', param.search);
    if (param.t_id) httpParams = httpParams.set('t_id', param.t_id);
    if (param.station_code) httpParams = httpParams.set('station_code', param.station_code);
    if (param.issue) httpParams = httpParams.set('issue', param.issue);
    if (param.from) httpParams = httpParams.set('from', param.from);
    if (param.to) httpParams = httpParams.set('to', param.to);
    if (param.order) httpParams = httpParams.set('order', param.order);
    if (param.order_by) httpParams = httpParams.set('order_by', param.order_by);

    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_by_resolver_id_get`,
      { params: httpParams }
    );
  }

  // get cw ticket related to resolver id
  get_cw_tickets_related_by_resolver_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_related_to_resolver_id_get?r_id=${param.r_id}&page=${param.page}${param['type'] ? '&type=' + param.type : ''}`
    );
  }

  get_cw_tickets_open_with_closure_requests(param: any) {
    let httpParams = new HttpParams()
      .set('u_id', param.u_id ?? '')
      .set('page', param.page ?? '');

    if (param.search) httpParams = httpParams.set('search', param.search);
    if (param.t_id) httpParams = httpParams.set('t_id', param.t_id);
    if (param.station_code) httpParams = httpParams.set('station_code', param.station_code);
    if (param.issue) httpParams = httpParams.set('issue', param.issue);
    if (param.from) httpParams = httpParams.set('from', param.from);
    if (param.to) httpParams = httpParams.set('to', param.to);
    if (param.order) httpParams = httpParams.set('order', param.order);
    if (param.order_by) httpParams = httpParams.set('order_by', param.order_by);

    return this.http.get(
      `${this.base_url}Api_admin/open_cw_tickets_with_closure_requests`,
      { params: httpParams }
    );
  }

  // get open cw ticket with closure requests count
  get_cw_tickets_open_with_closure_requests_count(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/open_cw_tickets_with_closure_requests_count?u_id=${param.u_id}`
    );
  }

  // get open cw ticket with actions requests pending count
  get_cw_tickets_with_entry_requests_count(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_with_entry_requests_count_get?u_id=${param.u_id}`
    );
  }

  get_payment_involved_tickets_by_raiser_id(param: any) {
    let httpParams = new HttpParams();

    if (param.page) httpParams = httpParams.set('page', param.page);
    if (param.r_id) httpParams = httpParams.set('r_id', param.r_id);
    if (param.search) httpParams = httpParams.set('search', param.search);
    if (param.t_id) httpParams = httpParams.set('t_id', param.t_id);
    if (param.station_code) httpParams = httpParams.set('station_code', param.station_code);
    if (param.issue) httpParams = httpParams.set('issue', param.issue);
    if (param.from) httpParams = httpParams.set('from', param.from);
    if (param.to) httpParams = httpParams.set('to', param.to);
    if (param.order) httpParams = httpParams.set('order', param.order);
    if (param.order_by) httpParams = httpParams.set('order_by', param.order_by);

    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_hq_payment_involved_get`,
      { params: httpParams }
    );
  }

  get_cw_tickets_closed_with_closure_requests(param: any) {
    let httpParams = new HttpParams()
      .set('u_id', param.u_id ?? '')
      .set('page', param.page ?? '');

    if (param.search) httpParams = httpParams.set('search', param.search);
    if (param.t_id) httpParams = httpParams.set('t_id', param.t_id);
    if (param.station_code) httpParams = httpParams.set('station_code', param.station_code);
    if (param.issue) httpParams = httpParams.set('issue', param.issue);
    if (param.from) httpParams = httpParams.set('from', param.from);
    if (param.to) httpParams = httpParams.set('to', param.to);
    if (param.order) httpParams = httpParams.set('order', param.order);
    if (param.order_by) httpParams = httpParams.set('order_by', param.order_by);

    return this.http.get(
      `${this.base_url}Api_admin/closed_cw_tickets_with_closure_requests`,
      { params: httpParams }
    );
  }

  // get open cw ticket with entry requests
  get_cw_tickets_open_with_entry_requests(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_with_entry_requests_get?u_id=${param.u_id}&page=${param.page}`
    );
  }

  // get closed cw ticket with approval
  get_cw_tickets_closed_with_approval(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_with_entry_approved_get?u_id=${param.u_id}&page=${param.page}`
    );
  }

  // get closed cw ticket with actions - hq
  get_cw_tickets_with_actions(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_with_actions_get?d_id=${param.d_id}&page=${param.page}` +
      (param.filter ? '&filter=' + param.filter : '') +
      (param.open_state !== undefined ? '&open_state=' + param.open_state : '') +
      (param.search ? '&search=' + param.search : '') +
      (param.t_id ? '&t_id=' + param.t_id : '') +
      (param.station_code ? '&station_code=' + param.station_code : '') +
      (param.issue ? '&issue=' + param.issue : '') +
      (param.from ? '&from=' + param.from : '') +
      (param.to ? '&to=' + param.to : '') +
      (param.order ? '&order=' + param.order : '') +
      (param.order_by ? '&order_by=' + param.order_by : '')
    );
  }

  // get arg complaint
  get_arg_complaints(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/arg_complaints_get?page=${param.page ?? ''}&u_id=${param.u_id ?? ''}${param['type'] ? '&type=' + param.type : ''}${param['d_id'] ? '&d_id=' + param.d_id : ''}`
    );
  }

  // get arg complaint by c_id like
  get_arg_complaints_by_search(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/arg_complaints_search_get?page=${param.page ?? ''}&u_id=${param.u_id ?? ''}${param['type'] ? '&type=' + param.type : ''}${param['d_id'] ? '&d_id=' + param.d_id : ''}`
    );
  }

  // get arg complaint unread count
  get_arg_complaints_count() {
    return this.http.get(
      `${this.base_url}Api_admin/arg_complaints_unread_count_get`
    );
  }

  // update arg complaint view status
  update_arg_complaints_view_status(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/arg_complaints_status_update?c_id=${param['c_id']}&status=${param['status']}`
    );
  }

  post_admin(params: any) {
    return this.http.post(`${this.base_url}Api_admin/admin_post`, params);
  }

  getTesterNumber() {
    return this.http.get(`${this.base_url}Api_admin/tester_number_get`);
  }

  generic_post(url: string, params: any) {
    return this.http.post(url, params);
  }

  get_id_key() {
    return this.http.get(`${this.base_url}Api_admin/id_key_get`);
  }

  post_civil_work_update(params: any) {
    return this.http.post(`${this.base_url}Api_admin/update_civil_work`, params);
  }

  post_fence_work_update(params: any) {
    return this.http.post(`${this.base_url}Api_admin/update_fence_work`, params);
  }

  get_master_districts() {
    return this.http.get(`${this.base_url}Api_admin/all_districts_get`);
  }

  get_station_status(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/get_station_status?id=${param.id}`
    );
  }

  get_station_status_by_district_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/arg_stations_by_district_get?d_id=${param.id}`
    );
  }

  get_master_taluks_by_district_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/taluks_by_district_id_get?d_id=${param.id}`
    );
  }

  get_master_firkas_by_taluk_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/firkas_by_taluk_id_get?t_id=${param.id}`
    );
  }

  get_master_villages_by_firka_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/villages_by_firka_id_get?f_id=${param.id}`
    );
  }

  get_arg_aws_stations() {
    return this.http.get(`${this.base_url}Api_admin/all_rainguage_station_get`);
  }

  get_arg_aws_stations_by_district_id(params: any) {
    return this.http.get(
      `${this.base_url}Api_admin/rainguage_station_by_district_id_get?d_id=${params.id}`
    );
  }

  get_arg_aws_station_by_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/rainguage_station_by_id_get?s_id=${param.id}`
    );
  }

  get_arg_aws_station_img_by_id(param: any) {
    return this.http.get(
      `${this.base_url}Api_admin/rainguage_station_img_by_id_get?s_id=${param.id}`
    );
  }

  /*************************
   * INVENTORY APIs
   *************************/

  get_inventory_departments() {
    return this.http.get(`${this.base_url}Api_inventory/get_departments`);
  }

  get_inventory_sources() {
    return this.http.get(`${this.base_url}Api_inventory/get_sources`);
  }

  get_equipment_list() {
    return this.http.get(`${this.base_url}Api_inventory/get_inventory`);
  }

  post_inventory(params: any) {
    return this.http.post(`${this.base_url}Api_inventory/add_inventory`, params);
  }

  validate_inventory_coords(params: any) {
    return this.http.get(
      `${this.base_url}api_inventory/validate_by_lat_long_get?lat=${params.lat}&lng=${params.lng}&t_id=${params.t_id}`
    );
  }

  get_inventory_stockhouse_get(param: any) {
    const url =
      `${this.base_url}Api_inventory/inventory_stockhouse_nearby_get?lat=${param['lat']}&lng=${param['lng']}` +
      (param['s_filter'] ? '&s_filter=' + param['s_filter'] : '') +
      (param['i_filter'] ? '&i_filter=' + param['i_filter'] : '');

    return this.http.get(url);
  }

  get_inventory_items_list(param: any) {
    return this.http.get(
      `${this.base_url}Api_inventory/inventory_items_list_get?unique_id=${param['unique_id']}`
    );
  }

  /*************************
   * RELIEF SHELTERS APIs
   *************************/

  // Updated to new Node endpoint (Item 113 in your table)
  get_relief_Shelters(param: any) {
    return this.http.get(
      `${this.base_url2}api/reliefCenter/getRC_entries?format=mobile&id=${param.id}`
    );
  }

  get_relief_Shelter_dis_tal_id(param: any) {
    return this.http.get(
      `${this.base_url}api_relief_center/shelter_dis_tal_by_vil_get?id=${param.id}`
    );
  }

  post_relief_Shelters(params: any) {
    return this.http.post(
      `${this.base_url}api_relief_center/admin_post`,
      params
    );
  }

  /*************************
   * VENDOR & MEMORANDUM APIs
   *************************/

  post_vendor(params: any) {
    return this.http.post(`${this.base_url}Api_vendor/vendor_post`, params);
  }

  get_mem_area_type() {
    return this.http.get(`${this.base_url2}index.php/API/Memorandum/area_type`);
  }

  get_mem_house_type() {
    return this.http.get(`${this.base_url2}index.php/API/Memorandum/house_type`);
  }

  get_mem_damage_cause_type() {
    return this.http.get(
      `${this.base_url2}index.php/API/Memorandum/cause_damage`
    );
  }

  get_mem_house_damage_type() {
    return this.http.get(
      `${this.base_url2}index.php/API/Memorandum/damage_type`
    );
  }

  /*************************
   * NEW / FILTERED & OTHER APIs
   *************************/

  get_cw_tickets_inbox_data(params: any) {
    return this.http.get(
      `${this.base_url}Api_admin/cw_tickets_filtered_get`,
      { params }
    );
  }

  officials_login_api(params: any) {
    return this.http.post(`${this.base_url2}api/Auth/login`, params, {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  getTndrraStationList(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.base_url2}api/fetch/tndrra/FetchData/stationList`
    );
  }

  getDailyReportsPdf(ddmmyyyy: string) {
    return this.http.get(
      `${this.base_url2}api/shared/daily_report/pdf/${ddmmyyyy}/`
    );
  }

  getHeatwaveReportsPdf(ddmmyyyy: string) {
    return this.http.get(
      `${this.base_url2}api/shared/daily_report/heatwaveReportsPdf/${ddmmyyyy}/`
    );
  }
}