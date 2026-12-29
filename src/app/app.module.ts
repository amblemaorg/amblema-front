import { BrowserModule, REMOVE_STYLES_ON_COMPONENT_DESTROY } from '@angular/platform-browser'
import { APP_ID, NgModule } from '@angular/core'
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { AngularSvgIconModule } from 'angular-svg-icon'

import { AppRoutingModule } from './app-routing.module'
import { AppComponent } from './app.component'

import { NgxsStoragePluginModule } from '@ngxs/storage-plugin'
import { NgxsModule } from '@ngxs/store'
import { environment } from '../environments/environment'

// states
import { ModulesState } from './store/states/e-learning/learning-modules.state'
import { UserState } from './store/states/e-learning/user.state'
import { StepsState } from './store/states/steps/project.state'
import { ResidenceInfoState } from './store/states/steps/residence-info.state'
import { WebState } from './store/states/web/web.state'
import { PecaState } from './store/states/peca/peca.state'

import { NbAuthModule } from '@nebular/auth'
import { NgbModalModule } from '@ng-bootstrap/ng-bootstrap'
import { NgSelectConfig } from '@ng-select/ng-select'
import { AllowAuthenticatedGuard } from './guards/allow-authenticated.guard'
import { DenyAuthenticatedGuard } from './guards/deny-authenticated.guard'
import { JwtInterceptor } from './interceptors/auth-jwt-interceptor'
import { YearBookState } from './store/yearbook/yearbook.action'

@NgModule({ declarations: [AppComponent],
    bootstrap: [AppComponent], imports: [BrowserModule,
        AppRoutingModule,
        AngularSvgIconModule.forRoot(),
        NgbModalModule,
        NbAuthModule.forRoot(),
        // -- NGXS --
        NgxsModule.forRoot([
            ModulesState,
            UserState,
            StepsState,
            ResidenceInfoState,
            WebState,
            PecaState,
            YearBookState,
        ], {
            compatibility: {
                strictContentSecurityPolicy: true,
            },
            selectorOptions: {
                injectContainerState: true,
                suppressErrors: true,
            },
            developmentMode: !environment.production,
        }),
        NgxsStoragePluginModule.forRoot({
            keys: [
                UserState,
                ModulesState,
                StepsState,
                ResidenceInfoState,
                PecaState,
                YearBookState,
            ],
        })], providers: [
        { provide: APP_ID, useValue: 'serverApp' },
        { provide: REMOVE_STYLES_ON_COMPONENT_DESTROY, useValue: false },
        AllowAuthenticatedGuard,
        DenyAuthenticatedGuard,
        {
            provide: HTTP_INTERCEPTORS,
            useClass: JwtInterceptor,
            multi: true,
        },
        provideHttpClient(withInterceptorsFromDi()),
    ] })
export class AppModule {
  constructor(ngSelectConfig: NgSelectConfig) {
    // @ng-select 14 hides .ng-placeholder via @if unless fixedPlaceholder is true; keep <=13 DOM
    // so existing CSS rules in _sharedpromote.scss still show placeholders on empty "" controls.
    ngSelectConfig.fixedPlaceholder = true
  }
}
