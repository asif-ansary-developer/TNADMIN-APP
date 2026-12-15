import { AfterViewInit, Component, NgZone, OnInit } from '@angular/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import * as CryptoJS from 'crypto-js';

import {
  PushNotifications,
  PushNotificationSchema,
} from '@capacitor/push-notifications';
import {
  AlertController,
  LoadingController,
  NavController,
  Platform,
  ToastController,
} from '@ionic/angular';
import { Location } from '@angular/common';
import { App } from '@capacitor/app';
import { AuthService } from './guard/auth.service';
import { Device } from '@capacitor/device';
import { firstValueFrom, take } from 'rxjs';
import { ApiService } from './providers/api.service';
import { RefreshHelperService } from './helper/refresh-helper.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent implements OnInit, AfterViewInit {
  constructor(
    private platform: Platform,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private location: Location,
    private navCtrl: NavController,
    private authService: AuthService,
    private api: ApiService,
    private zone: NgZone,
    private refreshHelper: RefreshHelperService
  ) {
    this.initializeApp();
    this.init();
  }
  ngAfterViewInit(): void {
    SplashScreen.hide();
  }

  ngOnInit(): void {
    // this.getDeliveredNotifications();
  }

  initializeApp() {
    this.platform.ready().then(async () => {
      this.addResumeListener();
      await this.addListeners();
      await this.registerNotifications();
      this.setStatusbar();
    });
  }

  async setStatusbar() {
    // const loader = await this.loadingCtrl.create({
    //   spinner: 'dots',
    //   mode: 'ios',
    //   // cssClass: 'loading-backdrop',
    // });
    // loader.present().then(() => {});

    if (this.location.isCurrentPathEqualTo('/login')) {
      setTimeout(() => {
        StatusBar.setStyle({ style: Style.Light });
        StatusBar.setBackgroundColor({ color: '#e1ebf5' });
      }, 500);
    } else {
      setTimeout(() => {
        StatusBar.setStyle({ style: Style.Light });
        StatusBar.setBackgroundColor({ color: '#f7f7f7' });
      }, 500);
    }
  }

  addListeners = async () => {
    await PushNotifications.removeAllListeners();

    await PushNotifications.addListener('registration', (token) => {
      console.log('FCM Registration Tokenn:', token.value);
      localStorage.setItem('deviceid', token.value);
    });

    await PushNotifications.addListener('registrationError', (err) => {
      console.error('Registration error: ', err.error);
    });

    await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification) => {
        console.log(
          'Push notification received: ',
          JSON.stringify(notification)
        );

        const data = notification?.data;
        if (!data) return;

        if (
          (data['redirect'] && data['content'] === 'ticket-system') ||
          data['content'] === 'login-approval'
        ) {
          this.zone.run(() => {
            const currentPath = this.location.path().split('?')[0];
            if (
              currentPath === '/ticket-system/ticket-raiser-action' ||
              currentPath === '/ticket-system/ticket-resolver-action' ||
              currentPath === '/ticket-system/view-status-vendor' ||
              currentPath === '/ticket-system/view-status-admin-2'
            ) {
              this.refreshHelper.needPageRefresh.next(true);
              setTimeout(() => {
                PushNotifications.removeAllDeliveredNotifications();
              }, 1000);
            }
          });
        }
      }
    );

    await PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (action) => {
        console.log('Push action performed:', JSON.stringify(action));

        const data = action?.notification?.data;
        if (!data) return;

        this.zone.run(() => {
          if (
            data['redirect'] &&
            data['content'] === 'ticket-system/view-complaints'
          ) {
            this.navCtrl.navigateForward('ticket-system/view-complaints', {
              replaceUrl: true,
            });
          } else if (
            data['redirect'] &&
            data['content'] === 'ticket-system'
          ) {
            try {
              const redirectObj =
                typeof data['redirect'] === 'string'
                  ? JSON.parse(data['redirect'])
                  : data['redirect'];

              this.navCtrl
                .navigateForward('ticket-system', { replaceUrl: true })
                .then(() => {
                  if (redirectObj?.['url']) {
                    this.navCtrl.navigateForward(redirectObj['url']);
                  }
                });
            } catch (e) {
              console.error('Invalid redirect payload:', e);
              this.navCtrl.navigateForward('ticket-system', {
                replaceUrl: true,
              });
            }
          }
        });
      }
    );
  };

  // registerNotifications = async () => {
  //   let permStatus = await PushNotifications.checkPermissions();

  //   if (permStatus.receive === 'prompt') {
  //     permStatus = await PushNotifications.requestPermissions();
  //   }

  //   if (permStatus.receive !== 'granted') {
  //     throw new Error('User denied permissions!');
  //   }

  //   await PushNotifications.register();
  // };

  registerNotifications = async () => {
    try {
      let permStatus = await PushNotifications.checkPermissions();

      if (
        permStatus.receive === 'prompt' ||
        permStatus.receive === 'prompt-with-rationale'
      ) {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive !== 'granted') {
        console.warn('Push notification permission not granted');
        return;
      }

      // Create the channel only on Android
      if (this.platform.is('android')) {
        await PushNotifications.createChannel({
          id: 'Push',
          name: 'Push',
          description: 'Notification alerts',
          importance: 5,
          visibility: 1,
          vibration: true,
        });
      }

      await PushNotifications.register();

      console.log('Push notification registration initiated');

    } catch (error) {
      console.error('Push notification registration failed:', error);
    }
  };

  getDeliveredNotifications = async () => {
    const notificationList =
      await PushNotifications.getDeliveredNotifications();
    console.log('delivered notifications', notificationList);
  };

  // init() {
  //   this.platform.backButton.subscribeWithPriority(1, () => {
  //     // console.log('Back press handler!');
  //     // console.log(JSON.stringify(this.location.path()));

  //     if (this.loadingCtrl.getTop != undefined) this.loadingCtrl.dismiss();
  //     if (this.toastCtrl.getTop != undefined) this.toastCtrl.dismiss();
  //     if (this.alertCtrl.getTop != undefined) this.alertCtrl.dismiss();

  //     if (
  //       this.location.isCurrentPathEqualTo('/no-connection') ||
  //       this.location.isCurrentPathEqualTo('/home')
  //     ) {
  //       navigator['app'].exitApp();
  //     } else {
  //       this.loadingCtrl.dismiss();
  //       this.navCtrl.back();
  //       // this.navController.pop();
  //     }
  //   });
  // }

  init() {
    this.platform.backButton.subscribeWithPriority(1, async () => {
      const topLoader = await this.loadingCtrl.getTop();
      if (topLoader) await topLoader.dismiss();

      const topToast = await this.toastCtrl.getTop();
      if (topToast) await topToast.dismiss();

      const topAlert = await this.alertCtrl.getTop();
      if (topAlert) await topAlert.dismiss();

      if (
        this.location.isCurrentPathEqualTo('/no-connection') ||
        this.location.isCurrentPathEqualTo('/home')
      ) {
        navigator['app'].exitApp();
      } else {
        this.navCtrl.back();
      }
    });
  }

  addResumeListener() {
    App.addListener('appStateChange', (state) => {
      if (state.isActive) {
        this.setStatusbar();
        if (this.platform.is('android') || this.platform.is('ios'))
          this.logDeviceIdnew();
        // this.checkIdentifer();
      }
    });
  }

  user_data;
  identifier = null;

  logDeviceIdnew = async () => {

    //check for the token expiry instead of null phone. number other wise exit login page 

    if (localStorage.getItem('official_login') == 'true') {
      const token = localStorage.getItem('officer_jwt_token');
      if (!token || this.isOfficialTokenExpired(token)) {
        this.authService.reset();
      }
      return; // Exit early — do NOT call post_admin with phone: null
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

          var params = JSON.stringify({
            phone: localStorage.getItem('phone'),
            device_id: localStorage.getItem('deviceid'),
            id: id,
            extra_param:
              this.platform.is('android') || this.platform.is('ios')
                ? 'login_admin_id_check'
                : 'login_admin',
            // extra_param: 'login_admin',
          });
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
                    this.setUserData();
                  } else if (this.user_data[0]['user_type'] == 'other') {
                    this.setUserData();
                  }
                } else {
                  this.authService.reset();
                }
              },
              (err) => {
                console.log('ERROR!: ', JSON.stringify(err));
                loadingEl.dismiss();
                this.authService.reset();
              }
            );
        });
    }
  };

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
        var params = JSON.stringify({
          phone: localStorage.getItem('phone'),
          device_id: localStorage.getItem('deviceid'),
          id: id,
          extra_param: 'login_admin_new',
          // extra_param: 'login_admin',
        });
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
              console.log('ERROR!: ', err);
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

  logDeviceId = async () => {
    const info = await Device.getId();
    console.log('id', JSON.stringify(info));
    this.identifier = info['identifier'];
    return this.identifier;
  };

  setUserData() {
    this.authService.setLoginState('true');
    localStorage.setItem('username', this.user_data[0]['username']);
    localStorage.setItem('dept_id', this.user_data[0]['dept_id']);
    localStorage.setItem('district_id', this.user_data[0]['district_id']);
    localStorage.setItem('district_name', this.user_data[0]['district_name']);
    localStorage.setItem(
      't_district_name',
      this.user_data[0]['t_district_name']
    );
    localStorage.setItem('role', this.user_data[0]['role']);
    localStorage.setItem('user_type', this.user_data[0]['user_type']);
    localStorage.setItem('name', this.user_data[0]['full_name']);
    this.authService.isAuthenticated.next(true);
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
