import {
  AlertController,
  LoadingController,
  NavController,
  Platform,

} from '@ionic/angular';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/guard/auth.service';
import { ApiService } from 'src/app/providers/api.service';
import * as CryptoJS from 'crypto-js';
import { firstValueFrom, take } from 'rxjs';
import { Device } from '@capacitor/device';
import { StatusBar, Style } from '@capacitor/status-bar';
import * as moment from 'moment';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import * as pdfjsLib from 'pdfjs-dist';

@ViewChild('pdfContainer')
@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
})
export class HomePage implements OnInit {
  localStr;
  _role;
  _dept_id;
  username;
  identifier = null;
  user_data;
  _moment;
  is_dev_login = false;
  isManualModalOpen = false;
  @ViewChild('pdfContainer', { static: false })
  pdfContainer!: ElementRef<HTMLDivElement>;
  manualPdfPath = '';
  constructor(
    private navCtrl: NavController,
    private authService: AuthService,
    private alertCtrl: AlertController,
    private api: ApiService,
    private loadingCtrl: LoadingController,
    private platform: Platform,

  ) {
    // localStorage.setItem('role', '96');
    // localStorage.setItem('username', 'dmt_001');




    this.localStr = localStorage;
    this._role = localStorage.getItem('role');
    this._dept_id = localStorage.getItem('dept_id');
    this.username = localStorage.getItem('username');
    this._moment = moment;
    this.is_dev_login =
      localStorage.getItem('dev_login') == 'true' ? true : false;
  }



  ngOnInit() { }
  ionViewWillEnter() {
    // this.logDeviceId();
    // this.checkIdentiferNew();
    this.logDeviceIdnew();
  }
  ionViewDidEnter() {
    setTimeout(() => {
      StatusBar.setStyle({ style: Style.Light });
      StatusBar.setBackgroundColor({ color: '#f7f7f7' });
    }, 100);
  }

  ngAfterViewInit() { }

  checkIdentiferNew() {
    this.loadingCtrl
      .create({
        keyboardClose: true,
        spinner: 'dots',
        cssClass: 'loading-backdrop',
        mode: 'ios',
      })
      .then(async (loadingEl) => {
        loadingEl.present();

        const id = await this.getCode();
        console.log('phone', id);
        console.log('phone', localStorage.getItem('phone'));

        var params = {
          phone: localStorage.getItem('phone'),
          device_id: localStorage.getItem('deviceid'),
          id: id,
          extra_param:
            this.platform.is('android') ||
              (this.platform.is('ios') && !this.is_dev_login)
              ? 'login_admin_id_check'
              : 'login_admin',
          // extra_param: 'login_admin',
        };
        console.log('param', params);
        this.api
          .post_admin(params)
          .pipe(take(1))
          .subscribe(
            (data) => {
              console.log(data);
              this.user_data = data;
              loadingEl.dismiss();

              if (Array.isArray(this.user_data)) {
                if (this.user_data[0]['user_type'] == 'admin') {
                  // this.showAlertAdmin();
                  // this.authService.showAlert('Welcome!', null);
                  this.setUserData();
                } else if (this.user_data[0]['user_type'] == 'other') {
                  // this.authService.showAlert('Welcome!', null);
                  this.setUserData();
                }
              } else {
                // this.authService.showAlert('Oops!', data['error']);
                this.authService.reset();
              }
            },
            (err) => {
              console.log('ERROR!: ', JSON.stringify(err));
              loadingEl.dismiss();
              // this.authService.showAlert('Failed!', 'Try again');
              this.authService.reset();
            }
          );
      });
  }
  checkIdentifer() {
    this.loadingCtrl
      .create({
        keyboardClose: true,
        spinner: 'dots',
        cssClass: 'loading-backdrop',
        mode: 'ios',
      })
      .then(async (loadingEl) => {
        loadingEl.present();
        var id =
          this.generateRandomString() +
          (await this.logDeviceId()) +
          '' +
          this.generateRandomString();
        console.log('phone', localStorage.getItem('phone'));

        var params = {
          phone: localStorage.getItem('phone'),
          device_id: localStorage.getItem('deviceid'),
          id: id,
          extra_param:
            this.platform.is('android') ||
              (this.platform.is('ios') && !this.is_dev_login)
              ? 'login_admin_id_check'
              : 'login_admin',
          // extra_param: 'login_admin',
        };
        console.log('param', params);
        this.api
          .post_admin(params)
          .pipe(take(1))
          .subscribe(
            (data) => {
              console.log(data);
              this.user_data = data;
              loadingEl.dismiss();

              if (Array.isArray(this.user_data)) {
                if (this.user_data[0]['user_type'] == 'admin') {
                  // this.showAlertAdmin();
                  // this.authService.showAlert('Welcome!', null);
                  this.setUserData();
                } else if (this.user_data[0]['user_type'] == 'other') {
                  // this.authService.showAlert('Welcome!', null);
                  this.setUserData();
                }
              } else {
                // this.authService.showAlert('Oops!', data['error']);
                this.authService.reset();
              }
            },
            (err) => {
              console.log('ERROR!: ', JSON.stringify(err));
              loadingEl.dismiss();
              // this.authService.showAlert('Failed!', 'Try again');
              this.authService.reset();
            }
          );
      });
  }

  async getCode(): Promise<string> {
    this.logDeviceId();
    const txt = await this.encryptData(this.identifier);
    return txt;
  }

  setUserData() {

    // localStorage.removeItem('official_login');
    // localStorage.removeItem('officer_jwt_token');
    // localStorage.removeItem('officer_profile');
    // localStorage.removeItem('officer_user_id');
    // localStorage.removeItem('officer_location_id');

    this.authService.setLoginState('true');
    localStorage.setItem('username', this.user_data[0]['username']);
    localStorage.setItem('district_id', this.user_data[0]['district_id']);
    localStorage.setItem('district_name', this.user_data[0]['district_name']);
    localStorage.setItem(
      't_district_name',
      this.user_data[0]['t_district_name']
    );
    localStorage.setItem('role', this.user_data[0]['role']);
    localStorage.setItem('user_type', this.user_data[0]['user_type']);
    localStorage.setItem('name', this.user_data[0]['full_name']);
    localStorage.setItem('dept_id', this.user_data[0]['dept_id']);

    this._role = localStorage.getItem('role');
    this._dept_id = localStorage.getItem('dept_id');
    this.username = localStorage.getItem('username');

    this.authService.isAuthenticated.next(true);

  }

  logDeviceId = async () => {
    const info = await Device.getId();
    console.log('id', JSON.stringify(info));
    this.identifier = info['identifier'];
  };
  //here
  logDeviceIdnew = async () => {

    // 1. District Official check: verify JWT instead of calling post_admin with mobilenumber if it is null backing login page 

    if (localStorage.getItem('official_login') === 'true') {
      const token = localStorage.getItem('officer_jwt_token');

      if (!token || this.isOfficialTokenExpired(token)) {
        this.authService.reset();
        return;
      }

      const profile = JSON.parse(
        localStorage.getItem('officer_profile') || '{}'
      );

      this.user_data = [
        {
          username: profile.username || localStorage.getItem('username'),
          full_name: localStorage.getItem('name') || profile.username || 'Admin',
          description: 'District Official',
          last_login: null,
          mobile_number: null,
          district_id: profile.district_id || '',
          role: String(profile.role || ''),
          location_id: profile.location_id || ''
        }
      ];

      console.log('Official welcome profile:', this.user_data);

      return;
    }


    if (
      localStorage.getItem('dev_login') == 'false' ||
      localStorage.getItem('dev_login') != 'true'
    ) {
      const info = await Device.getId();
      console.log('id', JSON.stringify(info));
      this.identifier = info['identifier'];

      this.loadingCtrl
        .create({
          keyboardClose: true,
          spinner: 'dots',
          cssClass: 'loading-backdrop',
          mode: 'ios',
        })
        .then(async (loadingEl) => {
          loadingEl.present();

          const id = await this.getCode();
          console.log('phone', id);
          console.log('phone', localStorage.getItem('phone'));

          var params = {
            phone: localStorage.getItem('phone'),
            device_id: localStorage.getItem('deviceid'),
            id: id,
            extra_param:
              this.platform.is('android') ||
                (this.platform.is('ios') && !this.is_dev_login)
                ? 'login_admin_id_check'
                : 'login_admin',
            // extra_param: 'login_admin',
          };
          console.log('param', params);
          this.api
            .post_admin(params)
            .pipe(take(1))
            .subscribe(
              (data) => {
                console.log(data);
                console.log('admin_post response:', data);
                loadingEl.dismiss();
                this.user_data = data;
                loadingEl.dismiss();

                if (Array.isArray(this.user_data)) {
                  if (this.user_data[0]['user_type'] == 'admin') {
                    // this.showAlertAdmin();
                    // this.authService.showAlert('Welcome!', null);
                    this.setUserData();
                  } else if (this.user_data[0]['user_type'] == 'other') {
                    // this.authService.showAlert('Welcome!', null);
                    this.setUserData();
                  }
                } else {
                  // this.authService.showAlert('Oops!', data['error']);
                  this.authService.reset();
                }
              },
              (err) => {
                console.log('ERROR!: ', JSON.stringify(err));
                loadingEl.dismiss();
                // this.authService.showAlert('Failed!', 'Try again');
                this.authService.reset();
              }
            );
        });
    } else {
      this.signInDev();
    }
  };
  phone_number;
  signInDev() {
    this.api.getTesterNumber().subscribe((data: string) => {
      this.phone_number = data;
      localStorage.setItem('phone', this.phone_number);
      this.loadingCtrl
        .create({
          keyboardClose: true,
          spinner: 'dots',
          cssClass: 'loading-backdrop',
          mode: 'ios',
        })
        .then((loadingEl) => {
          loadingEl.present();
          var id =
            this.generateRandomString() +
            this.identifier +
            '' +
            this.generateRandomString();
          console.log(id);
          var params = JSON.stringify({
            phone: this.phone_number,
            id: id,
            dev_login: true,
            extra_param: 'login_admin',
            // extra_param: 'login_admin',
          });
          // console.log('param', params);
          this.api
            .post_admin(params)
            .pipe(take(1))
            .subscribe(
              (data) => {
                console.log(data);
                this.user_data = data;
                loadingEl.dismiss();

                if (Array.isArray(this.user_data)) {
                  localStorage.setItem('dev_login', 'true');
                  if (this.user_data[0]['user_type'] == 'admin') {
                    this.setUserData();
                  } else if (this.user_data[0]['user_type'] == 'other') {
                    this.setUserData();
                  }
                } else {
                  this.authService.showAlert('Oops!', data['error']);
                  if (data['error'] != 'User not found') {
                  }
                }
              },
              (err) => {
                console.log('ERROR!: ', err);
                loadingEl.dismiss();
                this.authService.showAlert('Failed!', 'Try again');
                this.authService.isAuthenticated.next(false);
              }
            );
        });
    });
    // this.phone_number = '6282541645';
  }

  async encryptData(data: string) {
    const _key: any = await firstValueFrom(this.api.get_id_key());
    const key = CryptoJS.enc.Utf8.parse(_key['key'].padEnd(16, ' '));
    const iv = CryptoJS.lib.WordArray.random(16);
    const plaintext = data;
    const encrypted = CryptoJS.AES.encrypt(plaintext, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    const ciphertext = iv
      .concat(encrypted.ciphertext)
      .toString(CryptoJS.enc.Base64);
    console.log(ciphertext);

    return ciphertext;
  }

  route(url) {
    this.navCtrl.navigateForward(url);
  }

  generateRandomString(length: number = 7): string {
    const characters =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const charactersLength = characters.length;

    let result = '';
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charactersLength);
      result += characters[randomIndex];
    }

    return result;
  }

  logout() {
    this.alertCtrl
      .create({
        cssClass: 'alert-exit',
        message: 'Do you want to logout?',
        buttons: [
          { text: 'No', role: 'cancel' },
          {
            text: 'Logout',
            role: 'ok',
            handler: async () => {
              this.authService.reset();
            },
          },
        ],
      })
      .then((alertEl) => alertEl.present());
  }

  openUserManual() {
    const userRole = localStorage.getItem('role');

    console.log('========== USER MANUAL DEBUG ==========');
    console.log('Logged-in User Role:', userRole);

    this.manualPdfPath = this.getManualPdfPath();

    console.log('Selected Manual PDF:', this.manualPdfPath);

    if (!this.manualPdfPath) {
      console.warn('No User Manual found for role:', userRole);

      this.authService.showAlert(
        'User Manual',
        'User Manual is not available for this role.'
      );
      return;
    }

    console.log('Opening User Manual for role:', userRole);

    this.isManualModalOpen = true;
  }




  getManualPdfPath(): string {
    const role = localStorage.getItem('_role') ||
      localStorage.getItem('role');

    console.log('Logged-in Role ID:', role);

    switch (role) {
      case '1':
        return 'assets/usermanuals/usermanual-hq.pdf';

      case '96':
      case '94':
      case '98':
        return 'assets/usermanuals/usermanual-tahsildar.pdf';
      case 'ven':
      case 'ven_master':
        return 'assets/usermanuals/usermanual-ingen.pdf';

      default:
        console.warn('No manual configured for role ID:', role);
        return '';
    }
  }

  async loadManualPdf() {
    const container = this.pdfContainer?.nativeElement;

    if (!container || !this.manualPdfPath) {
      return;
    }

    container.innerHTML = 'Loading PDF...';

    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'assets/pdfjs/pdf.worker.min.js',
        document.baseURI
      ).toString();

      const pdfUrl = new URL(
        this.manualPdfPath,
        document.baseURI
      ).toString();

      const pdf = await pdfjsLib.getDocument(pdfUrl).promise;

      container.innerHTML = '';

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);

        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = container.clientWidth - 20;
        const scale = availableWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Unable to create canvas context');
        }

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        canvas.style.display = 'block';
        canvas.style.margin = '0 auto 12px';

        container.appendChild(canvas);

        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;
      }

    } catch (error) {
      console.error('PDF loading error:', error);

      container.innerHTML = '';
      container.textContent =
        'Unable to load the User Manual. Please try again.';
    }
  }

  private isOfficialTokenExpired(token: string): boolean {
    try {
      const payloadBase64 = token.split('.')[1];
      const decodedJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(decodedJson);
      if (!payload.exp) return false;
      return payload.exp < Math.floor(Date.now() / 1000);
    } catch {
      return true;
    }
  }
}