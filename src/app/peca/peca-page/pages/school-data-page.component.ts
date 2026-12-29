import { RejectionCommentsCustomBlockModel } from "./custom-blocks-models/rejection-comments.blockmodel";
import {
  schoolPermissions,
  teacherPermissions,
  sectionPermissions,
  studentPermissions,
  teacherPermissionsI,
  sectionPermissionsI,
  studentPermissionsI,
  schoolPermissionsI,
} from "./../blocks/peca-permissology";
import { SetSelectedProject } from "./../../../store/actions/peca/peca.actions";
import {
  Component,
  AfterViewInit,
  ViewChild,
  ViewContainerRef,
  ComponentFactoryResolver,
  OnInit,
  OnDestroy,
} from "@angular/core";
import { PecaPageComponent } from "../peca-page.component";
import { SCHOOL_DATA_CONFIG } from "./school-data-config";
import { Select } from "@ngxs/store";
import { PecaState } from "../../../store/states/peca/peca.state";
import { Observable, Subscription } from "rxjs";
import { GlobalService } from "../../../services/global.service";
import { schoolDataToSchoolFormMapper } from "../mappers/school-mappers";
import { teachersDataToTeachersTableMapper } from "../mappers/teacher-mappers";
import { schoolPicturesSliderDataToSchoolPicturesTableMapper } from "../mappers/school-prictures-slider-mappers";
import { isNullOrUndefined } from "src/app/services/type-guards";
import { ActivatedRoute } from "@angular/router";
import { Location } from "@angular/common";
import { UserState } from "../../../store/states/e-learning/user.state";
import { gradesAndSectionsDataToSectionsFormMapper } from "../mappers/teachers-in-sections-form-mappers";
import {
  TeacherCoevaluationService,
  CoevaluationStatusRecord,
} from "../../../services/peca/teacher-coevaluation.service";
import { CoevaluationCellValue } from "../blocks/teacher-coevaluation/coevaluation-cell.component";
import { sectionsAndStudentsDataToSectionsFormMapper } from "../mappers/sections-and-students-form-mappers";
import { ToastrService } from "ngx-toastr";

@Component({
    selector: "peca-school-data",
    templateUrl: "../peca-page.component.html",
    standalone: false
})
export class SchoolDataPageComponent
  extends PecaPageComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  @ViewChild("blocksContainer", { read: ViewContainerRef, static: false })
  container: ViewContainerRef;

  @Select(PecaState.getActivePecaContent) schoolData$: Observable<any>;
  @Select(UserState.user_id) userId$: Observable<string>;

  schoolDataSubscription: Subscription;
  userIdSubscription: Subscription;

  schoolFormData: any;
  schoolFormStatusData: any;
  teachersTableData: any;
  sliderPicturesData: any; // slider for school images
  gradesAndSectionsFormData: any;
  gradesAndSectionsTableData: any;
  studentsFormData: any;
  studentsTableData: any;

  currentStudentsGroup: string;
  studentsDataTemp: any;
  peca_id: string;

  currentUserId: string; // current user id on session

  // Coevaluación docente HQS: estatus por docente del PECA activo
  coevaluationStatuses: { [teacherId: string]: CoevaluationStatusRecord } = {};
  coevaluationPecaId: string;
  lastTeachersData: any[] = [];
  coevaluationSubscription: Subscription = new Subscription();
  requestIdToCancel: string; // if school data is in approval this holds last request id
  permissions: any = {};

  // controlling when data from school is loaded
  isInstanciated: boolean;
  loadedData: boolean;
  teachersFormData: { hiddenButton: boolean };
  schoolFormButton: {
    action: (
      | {
          extraData: { isToSendRequest: boolean };
          type: number;
          name: string;
          hidden?: undefined;
        }
      | {
          hidden: boolean;
          extraData: { isToSendRequest: boolean };
          type: number;
          name: string;
          margin?: string;
          direction?: string;
          removeMargin?: string;
        }
    )[];
  };

  // Main Config
  customConfig = SCHOOL_DATA_CONFIG;

  constructor(
    factoryResolver: ComponentFactoryResolver,
    private globals: GlobalService,
    route: ActivatedRoute,
    location: Location,
    private coevaluationService: TeacherCoevaluationService,
    private toastrService: ToastrService
  ) {
    super(factoryResolver, location, route);

    // El modal guardó o envió: refrescar el estatus en la tabla
    this.coevaluationSubscription.add(
      this.coevaluationService.changed$.subscribe(() =>
        this.loadCoevaluationStatuses()
      )
    );

    globals.blockIntancesEmitter.subscribe((data) => {
      data.blocks.forEach((block, name) =>
        this.blockInstances.set(name, block)
      );

      // if an action from a modal gets click then this view components' data don't get updated
      if (this.loadedData) this.updateMethods(data.fromModal ? false : true);
    });

    globals.blockIntancesTableRefresherEmitter.subscribe((data) => {
      if (data.tableName === "estudiantesTable") {
        this.currentStudentsGroup = data.id_string;
        this.setStudentsFormData(
          this.studentsDataTemp,
          false,
          sectionsAndStudentsDataToSectionsFormMapper,
          this.permissions
        );
        this.setBlockData("estudiantesTable", this.studentsTableData);
      }
    });

    this.instantiateComponent(this.customConfig);
  }

  ngOnInit() {
    if (this.globals.isBrowser) {
      const comes_from_steps =
        (this.route.snapshot.params &&
          this.route.snapshot.params.comesFromPreviousSteps) ||
        (this.route.snapshot.children &&
          this.route.snapshot.children.length > 0 &&
          this.route.snapshot.children[this.route.snapshot.children.length - 1]
            .params &&
          this.route.snapshot.children[this.route.snapshot.children.length - 1]
            .params.comesFromPreviousSteps);

      if (comes_from_steps) this.isFromSteps = true;
      else this.isFromSteps = false;
    }

    this.schoolDataSubscription = this.schoolData$.subscribe(
      (peca) => {
        if (!isNullOrUndefined(peca)) {
          const data = {
            school: {
              ...peca.activePecaContent.school,
              id: peca.selectedProject.school.id
                ? peca.selectedProject.school.id
                : "",
              pecaId: peca.activePecaContent.id,
            },
          };
          let { permissions } = peca.user;
          if (permissions)
            this.permissions = this.managePermissions(permissions);

          if (data.school.isInApproval)
            this.setCancelRequest(data.school.approvalHistory);
          else this.unsetCancelRequest();

          this.setSchoolFormStatusData(data.school);
          this.setSchoolFormData(
            data.school,
            schoolDataToSchoolFormMapper,
            this.permissions
          );

          const pecaChanged = this.coevaluationPecaId !== data.school.pecaId;
          if (pecaChanged) this.coevaluationStatuses = {};
          this.coevaluationPecaId = data.school.pecaId;
          this.setTeachersTableData(
            data.school.teachers,
            teachersDataToTeachersTableMapper,
            this.permissions
          );
          if (pecaChanged) this.loadCoevaluationStatuses();

          this.setSchoolPicturesTableData(
            data.school.isInApproval
              ? data.school.approvalHistory.length > 0
                ? data.school.approvalHistory[
                    data.school.approvalHistory.length - 1
                  ].detail.slider
                : []
              : data.school.slider,
            schoolPicturesSliderDataToSchoolPicturesTableMapper
          );

          this.setGradesAndSectionsFormData(
            data.school,
            gradesAndSectionsDataToSectionsFormMapper,
            this.permissions
          );

          this.peca_id = data.school.pecaId;

          // console.log("DATA SECTIONS: ", data.school);
          this.setStudentsFormData(
            data.school.sections,
            true,
            sectionsAndStudentsDataToSectionsFormMapper,
            this.permissions
          );

          this.userIdSubscription = this.userId$.subscribe(
            (user_id) => {
              this.currentUserId = user_id;
              this.loadedData = true;

              if (this.isInstanciated) this.updateMethods();
            },
            (error) => console.error(error)
          );
        }
        // this.updateDataToBlocks();
      },
      (error) => console.error(error)
    );
  }

  updateMethods(updateData: boolean = true) {
    this.updateDataToBlocks(updateData);
    this.updateStaticFetchers();
    this.updateDynamicFetchers();
  }

  updateDataToBlocks(updateData: boolean) {
    if (updateData) {
      // Render with new sections layout
      // School data
      this.setBlockData("schoolFormStatus", this.schoolFormStatusData); // Add Approval status text, "ver mas" button and comments to show
      this.setBlockData("schoolForm", this.schoolFormData);
      this.setBlockData("schoolFormButton", this.schoolFormButton);
      this.setBlockData("schoolPicturesTable", this.sliderPicturesData);
      // Teachers data
      this.setBlockData("teacherForm", this.teachersFormData);
      this.setBlockData("teachersTable", this.teachersTableData);
      // Grades and Sections data
      this.setBlockData(
        "gradosYSeccionesPostForm",
        this.gradesAndSectionsFormData
      );
      this.setBlockData(
        "gradosYSeccionesTable",
        this.gradesAndSectionsTableData
      );
      //Students data
      this.setBlockData("estudiantesPostForm", this.studentsFormData);
      this.setBlockData("estudiantesTable", this.studentsTableData);
    }
  }

  setCancelRequest(approvalHistory: any[]) {
    if (approvalHistory.length > 0)
      this.requestIdToCancel = approvalHistory[approvalHistory.length - 1].id;
  }
  unsetCancelRequest() {
    this.requestIdToCancel = null;
  }

  updateStaticFetchers() {
    // send and cancel school update request
    this.setBlockFetcherUrls("schoolFormButton", {
      put: `pecaprojects/school/${this.schoolFormData.pecaId}?userId=${this.currentUserId}`,
      cancel: this.requestIdToCancel
        ? `requestscontentapproval/${this.requestIdToCancel}`
        : null,
    });

    // create school teacher
    this.setBlockFetcherUrls("teacherForm", {
      post: `schools/teachers/${this.schoolFormData.id}`,
    });

    // create school section
    this.setBlockFetcherUrls("gradosYSeccionesPostForm", {
      post: `pecaprojects/sections/${this.schoolFormData.pecaId}`,
    });

    // create school student
    this.setBlockFetcherUrls("estudiantesPostForm", {
      post: `pecaprojects/students/${this.schoolFormData.pecaId}`,
    });
  }

  updateDynamicFetchers() {
    // school teacher update and delete
    this.createAndSetBlockFetcherUrls(
      "teacherModalForm",
      {
        put: (teacherId) =>
          `schools/teachers/${this.schoolFormData.id}/${teacherId}`,
      },
      "settings.data.id"
    );

    this.createAndSetBlockFetcherUrls(
      "teacherDeleteModal",
      {
        delete: (teacherId) =>
          `schools/teachers/${this.schoolFormData.id}/${teacherId}`,
      },
      "settings.dataFromRow.data.newData.id"
    );

    //
    // school section update and delete
    this.createAndSetBlockFetcherUrls(
      "gradesAndSectionsModalForm",
      {
        put: (sectionId) =>
          `pecaprojects/sections/${this.schoolFormData.pecaId}/${sectionId}`,
      },
      "settings.data.id"
    );

    this.createAndSetBlockFetcherUrls(
      "gradesAndSectionsDeleteModal",
      {
        delete: (sectionId) =>
          `pecaprojects/sections/${this.schoolFormData.pecaId}/${sectionId}`,
      },
      "settings.dataFromRow.data.newData.id"
    );

    //
    // school student update and delete
    this.createAndSetBlockFetcherUrls(
      "estudiantesModalForm",
      {
        put: (sectionId, studentId) =>
          `pecaprojects/students/${this.schoolFormData.pecaId}/${sectionId}/${studentId}`,
      },
      "settings.data.section",
      "settings.data.id"
    );

    this.createAndSetBlockFetcherUrls(
      "estudiantesDeleteModal",
      {
        delete: (sectionId, studentId) =>
          `pecaprojects/students/${this.schoolFormData.pecaId}/${sectionId}/${studentId}`,
      },
      "settings.dataFromRow.data.newData.section",
      "settings.dataFromRow.data.newData.id"
    );
  }

  setSchoolFormData(
    schoolData,
    _mapper?: Function,
    permissions?: schoolPermissionsI
  ) {
    if (_mapper) {
      this.schoolFormData = {
        ..._mapper(schoolData),
      };
      this.schoolFormButton = {
        action: [
          {
            extraData: { isToSendRequest: true },
            type: 2,
            name: "Adjuntar fotos",
          },
          {
            extraData: { isToSendRequest: true },
            hidden: !permissions.school_peca_edit,
            type: 4,
            name: "Enviar Solicitud",
            margin: "2",
            direction: "t",
            removeMargin: "l",
          },
        ],
      };
    } else {
      this.schoolFormData = schoolData;
    }
  }

  /**
   * @description Setting options of approval status text, actions of "ver mas" button and comments to show
   * @author Christopher Dallar Document This
   * @date 07/02/2022
   * @param {*} school
   * @memberof SchoolDataPageComponent
   */
  setSchoolFormStatusData(school) {
    const { approvalHistory, isInApproval } = school;

    this.schoolFormStatusData = new RejectionCommentsCustomBlockModel(
      approvalHistory,
      isInApproval
    ).getSettings().settings;
  }

  setTeachersTableData(
    teachersData,
    _mapper?: Function,
    permissions?: teacherPermissionsI
  ) {
    if (_mapper) {
      this.lastTeachersData = teachersData || [];
      const canCoevaluate = !!permissions.teacher_coevaluation;
      this.teachersFormData = {
        hiddenButton: !permissions.teacher_create,
      };
      this.teachersTableData = {
        data: _mapper(teachersData).map((row) => {
          if (!canCoevaluate) return row;
          const coevaluationLink = this.coevaluationLink(row);
          return {
            ...row,
            coevaluation: this.coevaluationCell(row),
            coevaluationLink,
            onCopyCoevaluationLink: coevaluationLink
              ? () => this.copyCoevaluationLink(coevaluationLink)
              : null,
          };
        }),
        isEditable: true,
        hiddenColumns: canCoevaluate ? [] : ["coevaluation"],
        classes: {
          hideView: !permissions.teacher_view,
          hideEdit: !permissions.teacher_edit,
          hideDelete: !permissions.teacher_delete,
        },
      };

      // console.log("setTeachersTableData", teachersData);
    } else {
      this.teachersTableData = teachersData;
    }
  }

  /** Enlace enviado al docente para su coevaluación, o null si aún no se ha enviado. */
  coevaluationLink(row: any): string | null {
    const record = this.coevaluationStatuses[row.id];
    if (!record || !record.emailSentAt || !record.token) return null;
    const origin =
      this.globals.isBrowser &&
      typeof window !== "undefined" &&
      window.location &&
      window.location.origin
        ? window.location.origin
        : "";
    return `${origin}/coevaluacion/${record.token}`;
  }

  copyCoevaluationLink(link: string) {
    if (!link || !this.globals.isBrowser) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(
        () =>
          this.toastrService.success("Enlace copiado al portapapeles", "Éxito"),
        () => this.fallbackCopyText(link)
      );
    } else {
      this.fallbackCopyText(link);
    }
  }

  private fallbackCopyText(text: string) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.opacity = "0";
    textArea.style.pointerEvents = "none";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand("copy");
      if (successful) {
        this.toastrService.success("Enlace copiado al portapapeles", "Éxito");
      } else {
        this.toastrService.error("No se pudo copiar el enlace", "Error");
      }
    } catch (err) {
      this.toastrService.error("No se pudo copiar el enlace", "Error");
    }
    document.body.removeChild(textArea);
  }

  /** Valor de la celda "Coevaluación" de un docente. */
  coevaluationCell(row: any): CoevaluationCellValue {
    const record = this.coevaluationStatuses[row.id];
    return {
      pecaId: this.coevaluationPecaId,
      teacherId: row.id,
      // Inactivos: sin botón, salvo para consultar una coevaluación ya iniciada
      canOpen: row.status === "1" || !!record,
      status: record ? record.status : "not_started",
      statusLabel: record ? record.statusLabel : "Sin iniciar",
      levelLabel: record ? record.levelLabel : null,
    };
  }

  loadCoevaluationStatuses() {
    if (!this.coevaluationPecaId || !this.permissions.teacher_coevaluation)
      return;
    const pecaId = this.coevaluationPecaId;
    this.coevaluationSubscription.add(
      this.coevaluationService.getStatuses(pecaId).subscribe(
        (response) => {
          if (pecaId !== this.coevaluationPecaId) return;
          this.coevaluationStatuses = (response.records || []).reduce(
            (acc, record) => {
              acc[record.teacherId] = record;
              return acc;
            },
            {}
          );
          this.setTeachersTableData(
            this.lastTeachersData,
            teachersDataToTeachersTableMapper,
            this.permissions
          );
          this.setBlockData("teachersTable", this.teachersTableData);
        },
        // Sin acceso o error: la columna queda en "Sin iniciar"
        () => {}
      )
    );
  }

  setSchoolPicturesTableData(sliderData, _mapper?: Function) {
    if (_mapper) {
      this.sliderPicturesData = {
        data: _mapper(sliderData),
        isEditable: this.requestIdToCancel ? false : true,
      };
    } else {
      this.sliderPicturesData = sliderData;
    }
  }

  setGradesAndSectionsFormData(
    gradesAdnSectionsData,
    _mapper?: Function,
    permissions?: sectionPermissionsI & teacherPermissionsI
  ) {
    if (_mapper) {
      const mapper = _mapper(gradesAdnSectionsData);
      this.gradesAndSectionsFormData = {
        setContent: true,
        contentToSet: ["docente"],
        data: {
          docente: mapper.teachers,
        },
        hiddenButton: !permissions.section_create,
      };
      this.gradesAndSectionsTableData = {
        data: mapper.sections,
        isEditable: true,
        classes: {
          hideView: !permissions.section_view,
          hideEdit: !permissions.section_edit,
          hideDelete: !permissions.section_delete,
        },
      };
    } else {
      this.gradesAndSectionsFormData = gradesAdnSectionsData.teachers;
      this.gradesAndSectionsTableData = gradesAdnSectionsData.sections;
    }
  }

  getFetcher({ fetcher, genProps }: { fetcher: string; genProps?: string[] }) {
    const params = [...genProps];
    switch (fetcher) {
      case "post_change_students":
        return {
          method: "post",
          urlString: `students/change/section/${params[0]}`,
        };
      case "put_delete_students":
        return {
          method: "put",
          urlString: `students/change/section/${params[0]}`,
        };
    }
  }

  setStudentsFormData(
    studentsData,
    both: boolean,
    _mapper?: Function,
    permissions?: studentPermissionsI
  ) {
    if (_mapper) {
      const mapper = _mapper(studentsData);
      if (both) {
        this.studentsFormData = {
          setContent: true,
          contentToSet: ["section", "grades"],
          data: {
            section: mapper.sections,
            grades: Object.keys(mapper.grades).map((grade) => {
              return mapper.grades[grade];
            }),
          },
          hiddenButton: !permissions.student_create,
        };
      }

      const section_name_index = this.currentStudentsGroup
        ? mapper.sections.findIndex((s) => {
            return s.id === this.currentStudentsGroup;
          })
        : -1;

      let { theGrade, theSection, theId } = {
        ...(this.currentStudentsGroup && section_name_index >= 0
          ? {
              theGrade: mapper.sections[section_name_index].grade,
              theSection: mapper.sections[section_name_index].name,
              theId: mapper.sections[section_name_index].id,
            }
          : { theGrade: "", theSection: "", theId: "" }),
      };

      const theAllSections =
        this.currentStudentsGroup && section_name_index >= 0
          ? mapper.sections.filter(
              (s) => !(s.grade === theGrade && s.name === theSection)
            )
          : [];

      const theGrades = Object.keys(mapper.grades).map((grade) => {
        return mapper.grades[grade];
      });

      let theData = [];
      if (Array.isArray(this.currentStudentsGroup)) {
        const aux = this.currentStudentsGroup
          ? this.currentStudentsGroup.forEach((sectionId) => {
              mapper.allStudents[sectionId].forEach((student) => {
                theData.push(student);
              });
            })
          : [];
      } else {
        theData = this.currentStudentsGroup
          ? mapper.allStudents[this.currentStudentsGroup]
          : [];
      }
      theData = this.sortStudentsByLastName(theData);
      if (!theSection) {
        theSection = " todas la secciones.";
      }
      // console.log("the section: ", theSection);
      // console.log("data: ", theData);
      this.studentsTableData = {
        data: theData,
        promoteData: {
          grades2P: {
            id: "grade2P",
            label: "Seleccione el grado a promover",
            items: theGrades.filter((g) =>
              theAllSections.some((s) => s.grade === g.id)
            ),
            placeholder: "Grados",
            loadingLabel: "Cargando grados...",
            loading: false,
          },
          sections2P: {
            id: "section2P",
            label: "Seleccione la sección a promover",
            items: [],
            placeholder: "Sección",
            loadingLabel: "Cargando secciones...",
            loading: false,
          },
        },
        hasTitle: {
          ...(this.currentStudentsGroup && section_name_index >= 0
            ? {
                tableTitle: `Estudiantes de ${mapper.grades[theGrade].name}, sección ${theSection}`,
                tableTitle2: `Cantidad de estudiantes de ${mapper.grades[theGrade].name}, sección ${theSection}: ${theData.length}`,
                tableGrade: theGrade,
                tableSection: theSection,
                sectionKey: "sections",
                allSections: theAllSections,
                peca_id: this.peca_id,
                section_id: theId,
                getFetcher: (fetcher: string, ...genProps) =>
                  this.getFetcher({
                    fetcher,
                    genProps,
                  }),
              }
            : {
                tableTitle: "",
                tableTitle2: "",
                tableGrade: "",
                tableSection: "",
                sectionKey: "section",
                allSections: [],
                peca_id: "",
                section_id: "",
                getFetcher: null,
              }),
        },
        isEditable: true,
        classes: {
          hideView: !permissions.student_view,
          hideEdit: !permissions.student_edit,
          hideDelete: !permissions.student_delete,
        },
      };
    } else {
      this.studentsFormData = studentsData;
      this.studentsTableData = studentsData[0].students;
    }
    // localStorage.setItem(
    //   "stud_data",
    //   JSON.stringify(this.studentsTableData.data)
    // );
    this.studentsDataTemp = studentsData;
  }

  /**
   * Ordena estudiantes por apellido y luego por nombre (collation en español:
   * ignora mayúsculas y acentos, respeta la ñ). No muta el arreglo original.
   */
  private sortStudentsByLastName(students: any[]): any[] {
    const collator = new Intl.Collator("es", { sensitivity: "base" });
    return [...(students || [])].sort(
      (a, b) =>
        collator.compare((a && a.lastName) || "", (b && b.lastName) || "") ||
        collator.compare((a && a.name) || "", (b && b.name) || "")
    );
  }

  managePermissions(permissionsArray) {
    return [
      ...schoolPermissions.actions,
      ...teacherPermissions.actions,
      ...sectionPermissions.actions,
      ...studentPermissions.actions,
    ].reduce((permissionsObj, permission) => {
      if (permissionsArray)
        permissionsObj[permission] = permissionsArray.includes(permission);
      return permissionsObj;
    }, {});
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.instantiateBlocks(this.container);
      this.isInstanciated = true;
    });
  }

  ngOnDestroy() {
    this.isFromSteps = null;
    this.isInstanciated = false;
    this.loadedData = false;
    this.schoolDataSubscription.unsubscribe();
    this.coevaluationSubscription.unsubscribe();
  }
}
