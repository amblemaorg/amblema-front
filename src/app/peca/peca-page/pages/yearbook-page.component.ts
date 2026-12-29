import { yearbookPermissions } from './../blocks/peca-permissology';
import {
  Component,
  ComponentFactoryResolver,
  ViewContainerRef,
  ViewChild,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { Select, Store } from '@ngxs/store';
import { PecaPageComponent } from '../peca-page.component';
import { MapperYearBookWeb } from './yearbook-config';
import { PecaState } from '../../../store/states/peca/peca.state';
import { Observable, Subscription } from 'rxjs';
import { amblemarioMapper } from '../mappers/amblemario-mapper';
import { PdfYearbookService, YearbookContentOrder } from 'src/app/services/peca/pdf-yearbook.service';
import {
  SetYearBook,
  YearBookState,
} from 'src/app/store/yearbook/yearbook.action';
import { ToastrService } from 'ngx-toastr';
import { distinctUntilChanged } from 'rxjs/internal/operators/distinctUntilChanged';
// import { SetFalseMakingAction } from "../../../store/yearbook/yearbook.action";

@Component({
    selector: 'peca-yearbook',
    templateUrl: '../peca-page.component.html',
    standalone: false
})
// @ts-ignore
export class YearbookPageComponent extends PecaPageComponent
  implements OnInit, OnDestroy {
  @ViewChild('blocksContainer', { read: ViewContainerRef, static: false })
  container: ViewContainerRef;
  @Select(PecaState.getActivePecaContent) pecaData$: Observable<any>;
  // @Select(YearBookState.yearbookState) ybState$: Observable<any>;
  ybData: any;
  subscription: Subscription = new Subscription();
  ybSubscription: Subscription = new Subscription();

  pecaData: any;
  yearbookData: any;
  title: string;

  isInstantiating: boolean;

  contentOrder: YearbookContentOrder = null;
  contentOrderPecaId: string = null;

  constructor(
    private store: Store,
    toastr: ToastrService,
    factoryResolver: ComponentFactoryResolver,
    pdfYearbookService: PdfYearbookService,
  ) {
    super(factoryResolver, null, null, pdfYearbookService, toastr);
  }

  ngOnInit() {
    let countRespExecuted = 0; // Forma temporal para evitar que ingresen a la vista previa del amblemario pdf con datos incorrecto, porque los datos correctos vienen la segunda vez que se realiza la petición
    this.subscription = this.pecaData$
      .pipe(
        distinctUntilChanged((prev, curr) =>
          prev && curr && prev.activePecaContent && curr.activePecaContent
            ? JSON.stringify(prev.activePecaContent.yearbook) ===
            JSON.stringify(curr.activePecaContent.yearbook)
            : false,
        ),
      )
      .subscribe(
        async (data) => {
          countRespExecuted++;
          // console.log({ data });

          this.setPdfBtnLoading();

          if (!this.isInstantiating) {
            if (
              data &&
              data.activePecaContent &&
              Object.keys(data.activePecaContent).length > 1
            ) {
              let sectionsArray = [];
              if (data.activePecaContent.school && data.activePecaContent.school.sections) {
                sectionsArray = data.activePecaContent.school.sections.map(s => ({ ...s }));
                try {
                  const groupedRes = await this.pdfYearbookService.getSectionGrouping(data.activePecaContent.id);
                  if (groupedRes && groupedRes.data) {
                    const groupedData = groupedRes.data;
                    sectionsArray.forEach(s => {
                      const g = groupedData.find(grp => grp.sectionId === s.id);
                      s.groupedWith = g ? g.groupedWith : null;
                    });
                  }
                } catch (e) {
                  console.error('Error fetching grouped sections', e);
                }
              }
              await this.loadContentOrder(data.activePecaContent.id);

              const currentYearBook = {
                ...data.activePecaContent.yearbook,
                sections: sectionsArray,
                userId: data.user.id,
                pecaId: data.activePecaContent.id,
              };

              let {
                approvalHistory,
                isInApproval,
                pecaId,
                userId,
              } = currentYearBook;

              const lastRequest =
                approvalHistory.length > 0
                  ? approvalHistory[approvalHistory.length - 1]
                  : null;
              let currentStatus = lastRequest ? +lastRequest.status : 1;
              let comments = lastRequest ? lastRequest.comments : null;
              const yearbookHasNotApprovedRequest =
                !isInApproval &&
                !!lastRequest &&
                currentStatus !== 2 &&
                currentStatus !== 4;
              let newYearBook = {
                ...currentYearBook,
                status: currentStatus,
                comments,
              };

              if (isInApproval || yearbookHasNotApprovedRequest) {
                const lastYearBookRequest = lastRequest.detail;
                const hasRichText = (value: any): boolean =>
                  !!value &&
                  String(value)
                    .replace(/<[^>]*>/g, '')
                    .replace(/&nbsp;/g, ' ')
                    .trim().length > 0;
                const resolveText = (requested: any, fallback: any): string =>
                  hasRichText(requested) ? requested : fallback || '';

                // console.log('lastYearBookRequest', { lastRequest });

                // Merge data from last yearbook in approval with updated yearbook data
                newYearBook = {
                  pecaId,
                  userId,
                  status: currentStatus,
                  comments: comments,
                  approvalHistory: currentYearBook.approvalHistory,
                  isInApproval: currentYearBook.isInApproval,
                  sponsor: {
                    ...currentYearBook.sponsor,
                    image:
                      /* (this.ybData && this.ybData.sponsor.image && this.ybData.sponsor.image.length ? this.ybData.sponsor.image : false) ||  */ lastYearBookRequest
                        .sponsor.image,
                    content:
                      /* (this.ybData && this.ybData.sponsor.content && this.ybData.sponsor.content.length ? this.ybData.sponsor.content : false) ||  */ lastYearBookRequest
                        .sponsor.content,
                  },
                  coordinator: {
                    ...currentYearBook.coordinator,
                    image:
                      /* (this.ybData && this.ybData.coordinator.image && this.ybData.coordinator.image.length ? this.ybData.coordinator.image : false) ||  */ lastYearBookRequest
                        .coordinator.image,
                    content:
                      /* (this.ybData && this.ybData.coordinator.content && this.ybData.coordinator.content.length ? this.ybData.coordinator.content : false) ||  */ lastYearBookRequest
                        .coordinator.content,
                  },
                  school: {
                    ...currentYearBook.school,
                    image:
                      /* (this.ybData && this.ybData.school.image && this.ybData.school.image.length ? this.ybData.school.image : false) ||  */ lastYearBookRequest
                        .school.image,
                    content:
                      /* (this.ybData && this.ybData.school.content && this.ybData.school.content.length ? this.ybData.school.content : false) ||  */ lastYearBookRequest
                        .school.content,
                  },
                  historicalReview: {
                    ...currentYearBook.historicalReview,
                    name: lastYearBookRequest.historicalReview.name,
                    image:
                      /* (this.ybData && this.ybData.historicalReview.image && this.ybData.historicalReview.image.length ? this.ybData.historicalReview.image : false) ||  */ lastYearBookRequest
                        .historicalReview.image,
                    content:
                      /* (this.ybData && this.ybData.historicalReview.content && this.ybData.historicalReview.content.length ? this.ybData.historicalReview.content : false) ||  */ lastYearBookRequest
                        .historicalReview.content,
                  },
                  lapse1: {
                    ...currentYearBook.lapse1,
                    activities: currentYearBook.lapse1.activities.map(
                      (activity) => {
                        const activityRequested = lastYearBookRequest.lapse1.activities.filter(
                          ({ id }) => activity.id === id,
                        );

                        const descriptionReturnValue = resolveText(
                          activityRequested.length > 0
                            ? activityRequested[0].description
                            : '',
                          activity.description,
                        );
                        const imagesReturnValue =
                          activityRequested.length > 0
                            ? activityRequested[0].images
                            : [];

                        return {
                          ...activity,
                          description: /* (this.ybData && lapse1Activities[activity.id] && lapse1Activities[activity.id].description && lapse1Activities[activity.id].description.length ? lapse1Activities[activity.id].description : false)
                          ||  */ descriptionReturnValue,
                          images: /* (this.ybData && lapse1Activities[activity.id] && lapse1Activities[activity.id].images && lapse1Activities[activity.id].images.length ? determineImgs(imagesReturnValue, lapse1Activities[activity.id].images) : false)
                          ||  */ imagesReturnValue,
                        };
                      },
                    ),
                    logicDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse1.logicDiagnosticAnalysis,
                      currentYearBook.lapse1.logicDiagnosticAnalysis,
                    ),
                    mathDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse1.mathDiagnosticAnalysis,
                      currentYearBook.lapse1.mathDiagnosticAnalysis,
                    ),
                    readingDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse1.readingDiagnosticAnalysis,
                      currentYearBook.lapse1.readingDiagnosticAnalysis,
                    ),
                    environmentalDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse1.environmentalDiagnosticAnalysis,
                      currentYearBook.lapse1.environmentalDiagnosticAnalysis,
                    ),
                  },
                  lapse2: {
                    ...currentYearBook.lapse2,
                    activities: currentYearBook.lapse2.activities.map(
                      (activity) => {
                        const activityRequested = lastYearBookRequest.lapse2.activities.filter(
                          ({ id }) => activity.id === id,
                        );

                        const descriptionReturnValue = resolveText(
                          activityRequested.length > 0
                            ? activityRequested[0].description
                            : '',
                          activity.description,
                        );
                        const imagesReturnValue =
                          activityRequested.length > 0
                            ? activityRequested[0].images
                            : [];

                        return {
                          ...activity,
                          description: /* (this.ybData && lapse2Activities[activity.id] && lapse2Activities[activity.id].description && lapse2Activities[activity.id].description.length ? lapse2Activities[activity.id].description : false)
                          ||  */ descriptionReturnValue,
                          images: /* (this.ybData && lapse2Activities[activity.id] && lapse2Activities[activity.id].images && lapse2Activities[activity.id].images.length ? determineImgs(imagesReturnValue, lapse2Activities[activity.id].images) : false)
                          ||  */ imagesReturnValue,
                        };
                      },
                    ),
                    logicDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse2.logicDiagnosticAnalysis,
                      currentYearBook.lapse2.logicDiagnosticAnalysis,
                    ),
                    mathDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse2.mathDiagnosticAnalysis,
                      currentYearBook.lapse2.mathDiagnosticAnalysis,
                    ),
                    readingDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse2.readingDiagnosticAnalysis,
                      currentYearBook.lapse2.readingDiagnosticAnalysis,
                    ),
                    environmentalDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse2.environmentalDiagnosticAnalysis,
                      currentYearBook.lapse2.environmentalDiagnosticAnalysis,
                    ),
                  },
                  lapse3: {
                    ...currentYearBook.lapse3,
                    activities: currentYearBook.lapse3.activities.map(
                      (activity) => {
                        const activityRequested = lastYearBookRequest.lapse3.activities.filter(
                          ({ id }) => activity.id === id,
                        );

                        const descriptionReturnValue = resolveText(
                          activityRequested.length > 0
                            ? activityRequested[0].description
                            : '',
                          activity.description,
                        );
                        const imagesReturnValue =
                          activityRequested.length > 0
                            ? activityRequested[0].images
                            : [];

                        return {
                          ...activity,
                          description: /* (this.ybData && lapse3Activities[activity.id] && lapse3Activities[activity.id].description && lapse3Activities[activity.id].description.length ? lapse3Activities[activity.id].description : false)
                          ||  */ descriptionReturnValue,
                          images: /* (this.ybData && lapse3Activities[activity.id] && lapse3Activities[activity.id].images && lapse3Activities[activity.id].images.length ? determineImgs(imagesReturnValue, lapse3Activities[activity.id].images) : false)
                          ||  */ imagesReturnValue,
                        };
                      },
                    ),
                    logicDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse3.logicDiagnosticAnalysis,
                      currentYearBook.lapse3.logicDiagnosticAnalysis,
                    ),
                    mathDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse3.mathDiagnosticAnalysis,
                      currentYearBook.lapse3.mathDiagnosticAnalysis,
                    ),
                    readingDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse3.readingDiagnosticAnalysis,
                      currentYearBook.lapse3.readingDiagnosticAnalysis,
                    ),
                    environmentalDiagnosticAnalysis: resolveText(
                      lastYearBookRequest.lapse3.environmentalDiagnosticAnalysis,
                      currentYearBook.lapse3.environmentalDiagnosticAnalysis,
                    ),
                  },
                  groupPhoto: lastYearBookRequest.groupPhoto || currentYearBook.groupPhoto || null,
                  sections: currentYearBook.sections.map((section) => {
                    const sectionRequested = lastYearBookRequest.sections.filter(
                      ({ id }) => section.id === id,
                    );
                    const returnValue =
                      sectionRequested.length > 0
                        ? sectionRequested[0].image
                        : '';
                    return {
                      ...section,
                      image: /* (this.ybData && theSections[section.id] && theSections[section.id].image && theSections[section.id].image.length ? theSections[section.id].image : false) ||  */ returnValue,
                    };
                  }),
                };
              }

              const { permissions } = data.user;
              const permissionsObj = this.managePermissions(permissions);

              let activePecaContentAmblemario = null;

              if (data.activePecaContent.yearbook) {
                if (data.activePecaContent.yearbook.approvalHistory) {
                  activePecaContentAmblemario = data.activePecaContent.yearbook.approvalHistory.findLast(
                    (yearbookAppHistory) => {
                      // const { isInApproval } = yearbookAppHistory.detail;

                      const status = yearbookAppHistory.status;
                      // !isInApproval &&
                      return status == 2;
                    },
                  );
                }
              }

              if (activePecaContentAmblemario) {
                // Temporal solution while is fixed back-end problem
                const { detail } = activePecaContentAmblemario;
                const mergeLapseForPdf = (detailLapse: any, approvedLapse: any) => {
                  const baseLapse = detailLapse || approvedLapse || {};
                  const approvedActivities =
                    (approvedLapse && approvedLapse.activities) || [];
                  const detailActivities =
                    (detailLapse && detailLapse.activities) || [];
                  const approvedById = approvedActivities.reduce((acc, act) => {
                    acc[act.id] = act;
                    return acc;
                  }, {});
                  const sourceActivities =
                    detailActivities.length > 0
                      ? detailActivities
                      : approvedActivities;
                  const activities = sourceActivities.map((act) => {
                    const approvedAct = approvedById[act.id];
                    return {
                      ...act,
                      description: approvedAct
                        ? approvedAct.description
                        : act.description,
                    };
                  });
                  return {
                    ...baseLapse,
                    activities,
                    readingDiagnosticAnalysis: approvedLapse
                      ? approvedLapse.readingDiagnosticAnalysis
                      : baseLapse.readingDiagnosticAnalysis,
                    mathDiagnosticAnalysis: approvedLapse
                      ? approvedLapse.mathDiagnosticAnalysis
                      : baseLapse.mathDiagnosticAnalysis,
                    logicDiagnosticAnalysis: approvedLapse
                      ? approvedLapse.logicDiagnosticAnalysis
                      : baseLapse.logicDiagnosticAnalysis,
                    environmentalDiagnosticAnalysis: approvedLapse
                      ? approvedLapse.environmentalDiagnosticAnalysis
                      : baseLapse.environmentalDiagnosticAnalysis,
                  };
                };

                const pecaData = {
                  ...data.activePecaContent,
                  school: {
                    ...data.activePecaContent.school,
                    sections: sectionsArray
                  },
                  yearbook: {
                    ...detail,
                    lapse1: mergeLapseForPdf(detail.lapse1, currentYearBook.lapse1),
                    lapse2: mergeLapseForPdf(detail.lapse2, currentYearBook.lapse2),
                    lapse3: mergeLapseForPdf(detail.lapse3, currentYearBook.lapse3),
                  },
                };

                this.setAmblemarioData(pecaData, lastRequest, amblemarioMapper);
                this.setPdfData(this.pecaData);
              }

              const diagnosticGoalTableData = await this.pdfYearbookService.getGoalSettingsTable();

              const yearBookConfig = await MapperYearBookWeb(
                newYearBook,
                diagnosticGoalTableData,
                this.pdfYearbookService,
                permissionsObj,
                this.store,
                this.contentOrder,
              );

              this.setPdfBtnLoading(false);
              // console.log('after loading false', {
              //   pecaDataPDF: this.pecaData,
              // });

              // this.setPdfBtnError(this.pecaData);

              this.instantiateComponent(yearBookConfig);
              this.doInstantiateBlocks();
            }
          }
        },
        (error) => console.error(error),
      );
  }

  /** Orden del contenido de lapsos (backoffice > Amblemario); se pide una sola vez por PECA */
  async loadContentOrder(pecaId: string) {
    if (this.contentOrder && this.contentOrderPecaId === pecaId) return;

    try {
      this.contentOrder = (await this.pdfYearbookService.getYearbookContentOrder(pecaId)) || {};
    } catch (e) {
      // Sin orden configurado se mantiene el orden por defecto
      console.error('Error fetching yearbook content order', e);
      this.contentOrder = {};
    }
    this.contentOrderPecaId = pecaId;
  }

  setAmblemarioData(pecaData, lastRequest, _mapper?: Function) {
    // console.log('setAmblemarioData', pecaData);

    if (_mapper) {
      this.pecaData = _mapper(pecaData, lastRequest, this.contentOrder);
    } else {
      this.pecaData = pecaData;
    }
  }

  managePermissions(permissionsArray) {
    return yearbookPermissions.actions.reduce((permissionsObj, permission) => {
      if (permissionsArray)
        permissionsObj[permission] = permissionsArray.includes(permission);
      return permissionsObj;
    }, {});
  }

  doInstantiateBlocks() {
    this.isInstantiating = true;
    setTimeout(() => {
      this.instantiateBlocks(this.container, true);
      this.isInstantiating = false;
    });
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
    this.ybSubscription.unsubscribe();
    this.ybData = null;
  }
}
