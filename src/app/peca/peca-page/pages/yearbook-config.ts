import { PdfYearbookService } from 'src/app/services/peca/pdf-yearbook.service';
import { YearbookConfig } from './../../../classes/yearbook/yearbook-config';
import { Store } from '@ngxs/store';
import {
  // SetLapseActivity,
  // SetSectionImage,
  // SetHistoricalReview,
  // SetSchool,
  // SetCoordinator,
  // SetSponsor,
  // SetLapseReadingAnalysis,
  // SetLapseMathAnalysis,
  // SetLapseLogicAnalysis,
  UpdateYearBookRequest,
  CancelYearBookRequest,
} from '../../../store/yearbook/yearbook.action';
import { FetchPecaContent } from '../../../store/actions/peca/peca.actions';
import { YearbookContentOrder } from 'src/app/services/peca/pdf-yearbook.service';
import { sortByContentOrder } from '../mappers/yearbook-content-order';
/**
 *
 * @function MapperYearBookWeb
 *
 * This function receives all the data as a parameter,
 * and the components are recreated according
 * to the data.
 */
export async function MapperYearBookWeb(
  yearBookData: any,
  diagnosticGoalTableData,
  pdfYearbookService: PdfYearbookService,
  permissions,
  store: Store,
  contentOrder: YearbookContentOrder = {},
) {
  const inputFileSizeLimitMb = 1;
  const inputImgAspectRatio = { width: 4, height: 3, tolerance: 0.02 };

  const pdfOptionsDefaultValues = await pdfYearbookService.getPrintOptions(
    yearBookData.pecaId,
  );

  // console.log('setOptInitValues', pdfOptionsDefaultValues);

  const yearbookPDFOptions = (store: string) => ({
    component: 'store-line-options',
    settings: {
      store: store.replace(/\s/g, ''),
      type: 'boolean',
      classes: 'justify-content-end',
      options: [
        {
          label: 'Añadir al PDF',
          key: 'print',
          value: true,
        },
      ],
      setOptInitValues: (opts = []) => {
        // console.log('setOptInitValues', pdfOptionsDefaultValues);
        const disabledSection = pdfOptionsDefaultValues.disablePages.find(
          (disabledSection) => disabledSection === store,
        );

        opts = opts.map((opt) => {
          if (!disabledSection) {
            return opt;
          }

          return {
            ...opt,
            value: false,
          };
        });

        return opts;
      },
      onChange: async ({ optSelected }) => {
        // console.log('yearbookPDFOptions');

        // console.log(store, { optSelected });
        const optionToPatch = {
          sectionsPrint: [
            {
              name: store,
              print: optSelected.value,
            },
          ],
        };
        // console.log('optionToPatch', optionToPatch);

        await pdfYearbookService.setPrintOptions(
          yearBookData.pecaId,
          optionToPatch,
        );
      },
    },
  });

  const yearbookPDFLapseOptions = (store: string, lapseKey: string) => ({
    component: 'store-line-options',
    settings: {
      store: store.replace(/\s/g, ''),
      type: 'boolean',
      classes: 'justify-content-end',
      options: [
        {
          label: 'Galería ampliada',
          key: 'expandGallery',
          value: true,
        },
        {
          label: 'Añadir al PDF',
          key: 'print',
          value: true,
        },
      ],
      onChange: async ({ optSelected, options }) => {
        // console.log('yearbookPDFOptions');

        // console.log(store, { optSelected });
        const optNotSelected = options.find(
          (opt) => opt.key !== optSelected.key,
        );

        if (!optNotSelected) return;

        const optionToPatch = {
          activitiesPrint: [
            {
              name: store,
              print: false,
              expandGallery: true,
              lapse: lapseKey,
            },
          ],
        };

        const optsToSet = [optNotSelected, optSelected];
        optsToSet.forEach((opt) => {
          switch (opt.key) {
            case 'expandGallery':
              optionToPatch.activitiesPrint[0].expandGallery = opt.value;
              break;
            case 'print':
              optionToPatch.activitiesPrint[0].print = opt.value;
              break;
          }
        });

        // console.log('optionToPatch', optionToPatch);

        await pdfYearbookService.setPrintOptions(
          yearBookData.pecaId,
          optionToPatch,
        );
      },
      setOptInitValues: (opts = []) => {
        // console.log('setOptInitValues', pdfOptionsDefaultValues);

        const activitiesPrint = pdfOptionsDefaultValues.activitiesPrint;
        const activitiesOfLapse: any[] = activitiesPrint[lapseKey];

        // console.log('activitiesOfLapse', activitiesOfLapse);

        if (!activitiesOfLapse) {
          return opts;
        }

        const optDefaultValue = activitiesOfLapse.find(
          (activity) => activity.name === store,
        );

        if (!optDefaultValue) {
          return opts;
        }

        opts = opts.map((opt) => {
          if (opt.key === 'expandGallery') {
            opt.value = optDefaultValue.expandGallery;
          }

          if (opt.key === 'print') {
            opt.value = optDefaultValue.print;
          }

          return opt;
        });

        return opts;
      },
    },
  });



  const { yearbook_edit, yearbook_delete } = permissions;

  const schoolSectionsConfig = createSectionsBlocksConfig(
    yearBookData.sections,
  );
  const lapse1Config = createLapseBlocksConfig('1', yearBookData);
  const lapse2Config = createLapseBlocksConfig('2', yearBookData);
  const lapse3Config = createLapseBlocksConfig('3', yearBookData);

  const groupPhotoState = {
    groupedSections: yearBookData.groupPhoto ? (yearBookData.groupPhoto.groupedSections || []) : [],
  };

  function getRequestId() {
    const theRequest =
      yearBookData['approvalHistory'] &&
        yearBookData['approvalHistory'] instanceof Array &&
        yearBookData['approvalHistory'].length
        ? yearBookData['approvalHistory']
        : null;
    return theRequest && theRequest[theRequest.length - 1].status === '1'
      ? theRequest[theRequest.length - 1].id
      : null;
  }

  function dispatchAction(section: string, data) {
    const requestId = getRequestId();
    const data_ = {
      pecaId: yearBookData.pecaId,
      userId: yearBookData.userId,
      section: section,
      partial: data,
      data: yearBookData,
      requestId: requestId,
    };
    store.dispatch(new UpdateYearBookRequest(data_));
  }

  function createSectionsBlocksConfig(schoolSections) {


    const dependentSectionIds = new Set<string>();
    schoolSections.forEach(s => {
      if (s.groupedWith) {
        s.groupedWith.split(',').forEach(sId => dependentSectionIds.add(sId));
      }
    });

    const sectionsOrdered = schoolSections.reduce((sectionsArray, section) => {
      const { id, grade, name } = section;
      const gradeName = `${determineGradeString(grade)}, sección ${name}`;

      let blocks: any[] = [createTitleComponent(gradeName)];

      if (!dependentSectionIds.has(id)) {

        blocks.push({
          component: 'textsbuttons',
          settings: {
            action: [
              {
                type: 19,
                name: 'Agrupar secciones',
              },
            ],
            onSaveGroupedTwoSections: async (groupedSections: string[]) => {
              let groupedWith = null;
              if (groupedSections && groupedSections.length > 1) {
                groupedWith = groupedSections.filter(sId => sId !== id).join(',');
              }
              const data = {
                id: id,
                sectionGrade: grade,
                sectionName: name,
                image: section.image,
                groupedWith: groupedWith
              };
              try {
                await pdfYearbookService.setSectionGrouping(yearBookData.pecaId, data);
                // The backend yearbook object hasn't changed its payload, so NGXS State distinctUntilChanged ignores the Fetch action update automatically.
                // Ergo we dispatch and trigger a hard sync to visually update the tree.
                store.dispatch([new FetchPecaContent(yearBookData.pecaId)]).subscribe(() => {
                  if (typeof window !== 'undefined') {
                    setTimeout(() => {
                      window.location.reload();
                    }, 1500);
                  }
                });
              } catch (e) {
                console.error(e);
              }
            },
            schoolSections: schoolSections,
            currentSection: id,
            groupedWith: section.groupedWith
          },
        });
      }

      blocks.push(
        {
          component: 'form-review',
          name: `grade${grade}-section${name}-form`,
          settings: {
            onSubmit: (values: any) => {
              const data = {
                sectionId: id,
                sectionGrade: grade,
                sectionName: name,
                image:
                  values.inputImg && values.inputImg.length
                    ? values.inputImg
                    : null,
              };
              // store.dispatch(new SetSectionImage(data));
              dispatchAction('sections', data);
            },

            fields: {
              inputImg: {
                name: `grade${grade}-section${name}-image`,
                label: 'Carga de imagen',
                value: section.image,
                disabled: /* yearBookData.isInApproval */ false,
                sizeLimitMb: inputFileSizeLimitMb,
                aspectRatio: inputImgAspectRatio,
              },
              button: {
                text: 'Guardar cambios',
                ingAction: 'Guardando...',
                hidden: /* yearBookData.isInApproval */ false,
              },
            },
          },
        },
        yearbookPDFOptions(`school-section__grade-${grade}-section-${name}`),
        {
          component: 'table',
          settings: {
            actions: false,
            columns: {
              name: { title: 'Estudiante', isFilterable: false },
            },
            tableCode: `grade${grade}-section${name}-table`,
            [`grade${grade}-section${name}-table`]: section.students.map(
              (student) => {
                return {
                  name: `${student.firstName} ${student.lastName}`,
                };
              },
            ),
            classes: {
              hideView: false,
              hideEdit: false,
              hideDelete: false,
            },
          },
        }
      );
      sectionsArray[`${grade}-${name}-${id}`] = blocks;
      return sectionsArray;
    }, {}); // Initial sectionsArray

    const sectionsReduced = Object.keys(sectionsOrdered)
      .sort()
      .reduce((theSections, section) => {
        theSections = [...theSections, ...sectionsOrdered[section]];
        return theSections;
      }, []);

    return sectionsReduced;
  }

  function getDiagGoalTableData(grade: string) {
    const diagGoal = diagnosticGoalTableData[grade];

    if (!diagGoal) {
      return {
        wordsPerMin: '0',
        multiplicationsPerMin: '0',
        operationsPerMin: '0',
      };
    }

    return diagGoal;
  }

  function getFirstLapseColumnData(
    yearBookData,
    diagnosticSummaryIdx: number,
    lapseNumber,
    readingTable,
    keyValue: string,
  ) {
    const { diagnosticSummary } = yearBookData['lapse1'];

    if (lapseNumber != 1) {
      readingTable['wordFirstLapse'] =
        diagnosticSummary[diagnosticSummaryIdx][keyValue];
    }

    return readingTable;
  }

  function createLapseBlocksConfig(lapseNumber, yearBookData) {
    const lapseName = `lapse${lapseNumber}`;
    const lapseData = yearBookData[lapseName];
    const maxLength = YearbookConfig.getFormDescriptionLimit(
      'globalLapsesDiagnostic',
    );
    const minLength = YearbookConfig.getFormDescriptionMinLimit(
      'globalLapsesDiagnostic',
    );
    const environmentalBlocks = [
      createTitleComponent('Diagnóstico de Ambiente'),
      {
        component: 'graphics-environment',
        settings: {
          chartId: `${lapseName}-environmental-graphic-not-pdf`,
          items: lapseData.environmentalSummary ? lapseData.environmentalSummary : [0, 0, 0, 0, 0],
          title: 'Diagnóstico de Ambiente'
        },
      },
      createTitleComponent('Análisis y resultado del diagnóstico de ambiente'),
      {
        component: 'form-review',
        name: 'environmental-analysis-form',
        settings: {
          onSubmit: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
            };
            dispatchAction('environmentalDiagnosticAnalysis', data);
          },
          onClickButton: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
              form: true,
            };
            dispatchAction('environmentalDiagnosticAnalysis', data);
          },
          fields: {
            description: {
              label: 'Análisis del diagnóstico de ambiente',
              placeholder: 'Análisis del diagnóstico de ambiente',
              value: lapseData.environmentalDiagnosticAnalysis,
              disabled: false,
              maxLength,
              minLength,
            },
            button: {
              type: 'button',
              text: 'Guardar cambios',
              ingAction: 'Guardando...',
              hidden: false,
            },
          },
        },
      },
      yearbookPDFOptions(
        `lapse${lapseNumber}__diagnostic--diagnosticEnvironmental-section`,
      ),
    ];
    const readingBlocks = [
      createTitleComponent('Diagnóstico de lectura'),
      {
        component: 'table',
        settings: {
          actions: false,
          columns: {
            grade: { title: 'Grado' },
            section: { title: 'Sección' },
            wordFirstLapse: {
              title: 'Resultado de lectura lapso 1',
              hide: lapseNumber == 1,
            },
            words: { title: `Resultado de lectura lapso ${lapseNumber}` },
            goal: { title: 'Meta' },
            wordsIndex: { title: `Índice de lectura lapso ${lapseNumber}` },
          },
          tableCode: 'readingTable',
          readingTable: lapseData.diagnosticSummary.map(
            (diagnostic, diagIdx) => {
              // const goal = diagnostic.grade'0.0';

              return getFirstLapseColumnData(
                yearBookData,
                diagIdx,
                lapseNumber,
                {
                  grade: determineGradeString(diagnostic.grade),
                  section: diagnostic.name,
                  words: diagnostic.wordsPerMin,
                  goal: getDiagGoalTableData(`grade${diagnostic.grade}`)
                    .wordsPerMin,
                  wordsIndex: diagnostic.wordsPerMinIndex,
                },
                'wordsPerMin',
              );
            },
          ),
          classes: {
            hideView: false,
            hideEdit: false,
            hideDelete: false,
          },
        },
      },
      createTitleComponent('Gráfico estadístico del diagnóstico de lectura'),
      {
        component: 'graphics',
        settings: {
          chartId: `${lapseName}-reading-graphic-not-pdf`,
          sendGraphicToPdf: null,
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de lectura',
          labels: lapseData.diagnosticSummary.map((diagnostic) => {
            const { grade, name } = diagnostic;
            return `${determineGradeString(grade)} ${name}`;
          }),
          items: lapseData.diagnosticSummary.map((diagnostic) => {
            return parseFloat(diagnostic.wordsPerMinIndex).toFixed(2);
          }),
        },
      },
      // Graphic not shown on page, for pdf rendering purpose only
      {
        component: 'graphics',
        settings: {
          hideChart: true,
          chartId: `${lapseName}-reading-graphic`,
          sendGraphicToPdf: 'diagnosticReading',
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de lectura',
          labels: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade, name, wordsPerMinIndex } = diagnostic;
              const realN = parseFloat(wordsPerMinIndex);
              if (realN != null && grade != '0')
                diagnosticFinal.push(`${determineGradeString(grade)} ${name}`);
              return diagnosticFinal;
            },
            [],
          ),
          items: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade } = diagnostic;
              const realN = parseFloat(diagnostic.wordsPerMinIndex);
              if (realN != null && grade != '0') diagnosticFinal.push(realN.toFixed(2));
              return diagnosticFinal;
            },
            [],
          ),
        },
      },
      createTitleComponent('Análisis y resultado del diagnóstico de lectura'),
      {
        component: 'form-review',
        name: 'reading-analysis-form',
        settings: {
          onSubmit: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
            };
            // store.dispatch(new SetLapseReadingAnalysis(data));
            dispatchAction('readingDiagnosticAnalysis', data);
          },
          onClickButton: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
              form: true,
            };
            dispatchAction('readingDiagnosticAnalysis', data);
          },
          fields: {
            description: {
              label: 'Análisis del diagnóstico de lectura',
              placeholder: 'Análisis del diagnóstico de lectura',
              value: lapseData.readingDiagnosticAnalysis,
              disabled: /* yearBookData.isInApproval */ false,
              maxLength,
              minLength,
            },
            button: {
              type: 'button',
              text: 'Guardar cambios',
              ingAction: 'Guardando...',
              hidden: /* yearBookData.isInApproval */ false,
            },
          },
        },
      },
      yearbookPDFOptions(
        `lapse${lapseNumber}__diagnostic--diagnosticReading-section`,
      ),
    ];
    const mathBlocks = [
      createTitleComponent('Diagnóstico de Multiplicación'),
      {
        component: 'table',
        settings: {
          actions: false,
          columns: {
            grade: { title: 'Grado' },
            section: { title: 'Sección' },
            wordFirstLapse: {
              title: 'Resultado de multiplicación lapso 1',
              hide: lapseNumber == 1,
            },
            multiplications: {
              title: `Resultado de multiplicación lapso ${lapseNumber}`,
            },
            goal: { title: 'Meta' },
            multiplicationsIndex: {
              title: `Índice de multiplicación lapso ${lapseNumber}`,
            },
          },
          tableCode: 'mathTable',
          mathTable: lapseData.diagnosticSummary.map((diagnostic, diagIdx) => {
            // return {
            //   grade: determineGradeString(diagnostic.grade),
            //   section: diagnostic.name,
            //   multiplications: diagnostic.multiplicationsPerMin,
            //   goal: getDiagGoalTableData(`grade${diagnostic.grade}`).multiplicationsPerMin,
            //   multiplicationsIndex: diagnostic.multiplicationsPerMinIndex,
            // };

            return getFirstLapseColumnData(
              yearBookData,
              diagIdx,
              lapseNumber,
              {
                grade: determineGradeString(diagnostic.grade),
                section: diagnostic.name,
                multiplications: diagnostic.multiplicationsPerMin,
                goal: getDiagGoalTableData(`grade${diagnostic.grade}`)
                  .multiplicationsPerMin,
                multiplicationsIndex: diagnostic.multiplicationsPerMinIndex,
              },
              'multiplicationsPerMin',
            );
          }),
          classes: {
            hideView: false,
            hideEdit: false,
            hideDelete: false,
          },
        },
      },
      createTitleComponent(
        'Gráfico estadístico del diagnóstico de multiplicación',
      ),
      {
        component: 'graphics',
        settings: {
          chartId: `${lapseName}-math-graphic-not-pdf`,
          sendGraphicToPdf: null,
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de multiplicación',
          labels: lapseData.diagnosticSummary.map((diagnostic) => {
            const { grade, name } = diagnostic;
            return `${determineGradeString(grade)} ${name}`;
          }),
          items: lapseData.diagnosticSummary.map((diagnostic) => {
            return parseFloat(diagnostic.multiplicationsPerMinIndex).toFixed(2);
          }),
        },
      },
      // Graphic not shown on page, for pdf rendering purpose only
      {
        component: 'graphics',
        settings: {
          hideChart: true,
          chartId: `${lapseName}-math-graphic`,
          sendGraphicToPdf: 'diagnosticMath',
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de multiplicación',
          labels: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade, name, multiplicationsPerMinIndex } = diagnostic;
              const realN = parseFloat(multiplicationsPerMinIndex);
              if (realN != null && grade != '0')
                diagnosticFinal.push(`${determineGradeString(grade)} ${name}`);
              return diagnosticFinal;
            },
            [],
          ),
          items: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade } = diagnostic;
              const realN = parseFloat(diagnostic.multiplicationsPerMinIndex);
              if (realN != null && grade != '0') diagnosticFinal.push(realN.toFixed(2));
              return diagnosticFinal;
            },
            [],
          ),
        },
      },
      createTitleComponent(
        'Análisis y resultado del diagnóstico de multiplicación',
      ),
      {
        component: 'form-review',
        name: 'math-analysis-form',
        settings: {
          onSubmit: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
            };
            // store.dispatch(new SetLapseMathAnalysis(data));
            dispatchAction('mathDiagnosticAnalysis', data);
          },
          onClickButton: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
              form: true,
            };
            dispatchAction('mathDiagnosticAnalysis', data);
          },
          fields: {
            description: {
              label: 'Análisis del diagnóstico de multiplicación',
              placeholder: 'Análisis del diagnóstico de multiplicación',
              value: lapseData.mathDiagnosticAnalysis,
              disabled: /* yearBookData.isInApproval */ false,
              maxLength,
              minLength,
            },
            button: {
              type: 'button',
              text: 'Guardar cambios',
              ingAction: 'Guardando...',
              hidden: /* yearBookData.isInApproval */ false,
            },
          },
        },
      },
      yearbookPDFOptions(
        `lapse${lapseNumber}__diagnostic--diagnosticMath-section`,
      ),
    ];
    const logicBlocks = [
      createTitleComponent('Diagnóstico de lógica matemática'),
      {
        component: 'table',
        settings: {
          actions: false,
          columns: {
            grade: { title: 'Grado' },
            section: { title: 'Sección' },
            wordFirstLapse: {
              title: 'Resultado de lógica matemática lapso 1',
              hide: lapseNumber == 1,
            },
            operations: {
              title: `Resultado de lógica matemática lapso ${lapseNumber}`,
            },
            goal: { title: 'Meta' },
            operationsIndex: {
              title: `Índice de lógica matemática lapso ${lapseNumber}`,
            },
          },
          tableCode: 'logicTable',
          logicTable: lapseData.diagnosticSummary.map((diagnostic, diagIdx) => {
            // return {
            //   grade: determineGradeString(diagnostic.grade),
            //   section: diagnostic.name,
            //   operations: diagnostic.operationsPerMin,
            //   goal: getDiagGoalTableData(`grade${diagnostic.grade}`).operationsPerMin,
            //   operationsIndex: diagnostic.operationsPerMinIndex,
            // };

            return getFirstLapseColumnData(
              yearBookData,
              diagIdx,
              lapseNumber,
              {
                grade: determineGradeString(diagnostic.grade),
                section: diagnostic.name,
                operations: diagnostic.operationsPerMin,
                goal: getDiagGoalTableData(`grade${diagnostic.grade}`)
                  .operationsPerMin,
                operationsIndex: diagnostic.operationsPerMinIndex,
              },
              'operationsPerMin',
            );
          }),
          classes: {
            hideView: false,
            hideEdit: false,
            hideDelete: false,
          },
        },
      },
      createTitleComponent(
        'Gráfico estadístico del diagnóstico de lógica matemática',
      ),
      {
        component: 'graphics',
        settings: {
          chartId: `${lapseName}-logic-graphic-not-pdf`,
          sendGraphicToPdf: null,
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de lógica matemática',
          labels: lapseData.diagnosticSummary.map((diagnostic) => {
            const { grade, name } = diagnostic;
            return `${determineGradeString(grade)} ${name}`;
          }),
          items: lapseData.diagnosticSummary.map((diagnostic) => {
            return parseFloat(diagnostic.operationsPerMinIndex).toFixed(2);
          }),
        },
      },
      // Graphic not shown on page, for pdf rendering purpose only
      {
        component: 'graphics',
        settings: {
          hideChart: true,
          chartId: `${lapseName}-logic-graphic`,
          sendGraphicToPdf: 'diagnosticLogic',
          lapseN: +lapseNumber,
          //legendName: yearBookData.school.name,
          legendName: 'Diagnóstico de lógica matemática',
          labels: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade, name, operationsPerMinIndex } = diagnostic;
              const realN = parseFloat(operationsPerMinIndex);
              if (realN != null && grade != '0')
                diagnosticFinal.push(`${determineGradeString(grade)} ${name}`);
              return diagnosticFinal;
            },
            [],
          ),
          items: lapseData.diagnosticSummary.reduce(
            (diagnosticFinal, diagnostic) => {
              const { grade } = diagnostic;
              const realN = parseFloat(diagnostic.operationsPerMinIndex);
              if (realN != null && grade != '0') diagnosticFinal.push(realN.toFixed(2));
              return diagnosticFinal;
            },
            [],
          ),
        },
      },
      createTitleComponent(
        'Análisis y resultado del diagnóstico de lógica matemática',
      ),
      {
        component: 'form-review',
        name: 'logic-analysis-form',
        settings: {
          onSubmit: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
              form: true,
            };
            // store.dispatch(new SetLapseLogicAnalysis(data));
            dispatchAction('logicDiagnosticAnalysis', data);
          },
          onClickButton: (values: any) => {
            const data = {
              lapse: lapseNumber,
              analysis: values.description,
              form: true,
            };
            dispatchAction('logicDiagnosticAnalysis', data);
          },
          fields: {
            description: {
              label: 'Análisis del diagnóstico de lógica matemática',
              placeholder: 'Análisis del diagnóstico de lógica matemática',
              value: lapseData.logicDiagnosticAnalysis,
              disabled: /* yearBookData.isInApproval */ false,
              maxLength,
              minLength,
            },
            button: {
              type: 'button',
              text: 'Guardar cambios',
              ingAction: 'Guardando...',
              hidden: /* yearBookData.isInApproval */ false,
            },
          },
        },
      },
      yearbookPDFOptions(
        `lapse${lapseNumber}__diagnostic--diagnosticLogic-section`,
      ),
    ];

    // Orden por defecto: diagnósticos y luego actividades; se reordena según backoffice > Amblemario
    const contentGroups = [
      { key: 'diagnosticEnvironmental', blocks: environmentalBlocks },
      { key: 'diagnosticReading', blocks: readingBlocks },
      { key: 'diagnosticMath', blocks: mathBlocks },
      { key: 'diagnosticLogic', blocks: logicBlocks },
      ...createActivitiesComponents(lapseData.activities, lapseNumber),
    ];

    return sortByContentOrder(
      contentGroups,
      (group) => group.key,
      contentOrder ? contentOrder[lapseName] : null,
    ).reduce((blocks, group) => [...blocks, ...group.blocks], []);
  }

  function createTitleComponent(title) {
    return {
      component: 'textsbuttons',
      settings: {
        title: {
          text: title,
          aligning: 'left',
          classes: 'font-weight-bold',
        },
        classes: 'yearbook align-items-start',
      },
    };
  }

  function createActivitiesComponents(activities: any[], lapseNumber) {
    const lapseName = `lapse${lapseNumber}`;
    return activities.map((activity) => {
      const { id, name, images, description } = activity;
      // console.log('createActivitiesComponents', activity);

      return { key: id, blocks: [
        createTitleComponent(name),
        {
          component: 'form-review',
          name: `${id}-form`,
          settings: {
            onSubmit: (values: any) => {
              const data = {
                lapse: lapseNumber,
                activityId: id,
                description: values.description,
                images:
                  values.inputImg && values.inputImg.length
                    ? values.inputImg
                    : [],
              };
              // store.dispatch(new SetLapseActivity(data));
              dispatchAction('activities', data);
            },
            fields: {
              inputImg: {
                name: `${lapseName}-${id}-images`,
                label: `Cargar de imágenes de ${name}`,
                disabled: /* yearBookData.isInApproval */ false,
                value: images,
                multiple: true,
                sizeLimitMb: inputFileSizeLimitMb,
                aspectRatio: inputImgAspectRatio,
              },
              description: {
                label: `Descripción de ${name}`,
                placeholder: `Descripción de ${name}`,
                disabled: /* yearBookData.isInApproval */ false,
                value: description,
                maxLength: YearbookConfig.getFormDescriptionLimit(
                  'globalLapsesActivities',
                ),
                minLength: YearbookConfig.getFormDescriptionMinLimit(
                  'globalLapsesActivities',
                ),
              },
              button: {
                text: 'Guardar cambios',
                ingAction: 'Guardando...',
                hidden: /* yearBookData.isInApproval */ false,
              },
            },
          },
        },
        yearbookPDFLapseOptions(
          `${lapseName}__${name}-${id}-section`,
          lapseName,
        ),
      ] };
    });
  }

  function determineGradeString(grade) {
    switch (grade) {
      case '0':
        return 'Preescolar';
      case '1':
        return '1er Grado';
      case '2':
        return '2do Grado';
      case '3':
        return '3er Grado';
      case '4':
        return '4to Grado';
      case '5':
        return '5to Grado';
      case '6':
        return '6to Grado';
      default:
        return `${grade} Grado`;
    }
  }

  const mostrarFeedback = (statusCode) => {
    return statusCode === 3;
  };
  const yearbookStatus = {
    component: 'textsbuttons',
    settings: {
      dateOrtext: {},
      status: {
        text: 'Estatus',
        subText: yearBookData.status,
        comments: yearBookData.comments,
      },
      action: mostrarFeedback(yearBookData.status)
        ? [
          {
            type: 9,
            name: 'Ver más',
          },
        ]
        : [],
    },
  };

  const YEARBOOK_CONFIG = {
    header: {
      title: 'AmbLeMario',
      download: {
        url: '#',
        name: 'Vista previa',
      },
      indexOption: {
        value: pdfOptionsDefaultValues.index,
      },
      positionTitleLeft: true,
    },
    blocks: [
      {
        component: 'profiles',
        settings: {
          items: [
            {
              childBlocks: [
                yearbookStatus,
                {
                  component: 'accordion',
                  settings: {
                    items: [
                      {
                        // -- Historical
                        title: yearBookData.school.name,
                        childBlocks: [
                          {
                            component: 'form-review',
                            name: 'historical-review-form',
                            settings: {
                              onSubmit: (values: any) => {
                                const data = {
                                  image:
                                    values.inputImg && values.inputImg.length
                                      ? values.inputImg
                                      : null,
                                  content: values.description,
                                  testing: 'testing',
                                };

                                // store.dispatch(new SetHistoricalReview(data));
                                //
                                dispatchAction('historicalReview', data);
                              },
                              fields: {
                                inputImg: {
                                  name: 'historical-review-image',
                                  label: 'Carga de imagen',
                                  value: yearBookData.historicalReview.image,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  sizeLimitMb: inputFileSizeLimitMb,
                                  aspectRatio: inputImgAspectRatio,
                                },
                                description: {
                                  label: 'Descripción reseña histórica',
                                  placeholder: 'Descripción reseña histórica',
                                  value: yearBookData.historicalReview.content,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  maxLength: YearbookConfig.getFormDescriptionLimit(
                                    'historical-review-form',
                                  ),
                                  minLength: YearbookConfig.getFormDescriptionMinLimit(
                                    'historical-review-form',
                                  ),
                                },
                                button: {
                                  text: 'Guardar cambios',
                                  ingAction: 'Guardando...',
                                  hidden: /* yearBookData.isInApproval */ false,
                                },
                              },
                            },
                          },
                          yearbookPDFOptions('historical-review-section'),
                        ],
                      },
                      {
                        // -- Sponsor
                        title: yearBookData.sponsor.name,
                        childBlocks: [
                          {
                            component: 'form-review',
                            name: 'sponsor-form',
                            settings: {
                              onSubmit: (values: any) => {
                                const data = {
                                  image:
                                    values.inputImg && values.inputImg.length
                                      ? values.inputImg
                                      : null,
                                  content: values.description,
                                };
                                // store.dispatch(new SetSponsor(data));
                                dispatchAction('sponsor', data);
                              },
                              fields: {
                                inputImg: {
                                  name: 'sponsor-image',
                                  label: 'Carga de imagen',
                                  value: yearBookData.sponsor.image,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  sizeLimitMb: inputFileSizeLimitMb,
                                  aspectRatio: inputImgAspectRatio,
                                },
                                description: {
                                  label: 'Descripción de padrino',
                                  placeholder: 'Descripción de padrino',
                                  value: yearBookData.sponsor.content,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  maxLength: YearbookConfig.getFormDescriptionLimit(
                                    'sponsor-form',
                                  ),
                                  minLength: YearbookConfig.getFormDescriptionMinLimit(
                                    'sponsor-form',
                                  ),
                                },
                                button: {
                                  text: 'Guardar cambios',
                                  ingAction: 'Guardando...',
                                  hidden: /* yearBookData.isInApproval */ false,
                                },
                              },
                            },
                          },
                          yearbookPDFOptions('sponsor-section'),
                        ],
                      },
                      {
                        // -- Coordinator
                        title: yearBookData.coordinator.name,
                        childBlocks: [
                          {
                            component: 'form-review',
                            name: 'coordinator-form',
                            settings: {
                              onSubmit: (values: any) => {
                                const data = {
                                  image:
                                    values.inputImg && values.inputImg.length
                                      ? values.inputImg
                                      : null,
                                  content: values.description,
                                };
                                // store.dispatch(new SetCoordinator(data));
                                dispatchAction('coordinator', data);
                              },
                              fields: {
                                inputImg: {
                                  name: 'coordinator-image',
                                  label: 'Carga de imagen',
                                  value: yearBookData.coordinator.image,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  sizeLimitMb: inputFileSizeLimitMb,
                                  aspectRatio: inputImgAspectRatio,
                                },
                                description: {
                                  label: 'Descripción de coordinador',
                                  placeholder: 'Descripción de coordinador',
                                  value: yearBookData.coordinator.content,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  maxLength: YearbookConfig.getFormDescriptionLimit(
                                    'coordinator-form',
                                  ),
                                  minLength: YearbookConfig.getFormDescriptionMinLimit(
                                    'coordinator-form',
                                  ),
                                },
                                button: {
                                  text: 'Guardar cambios',
                                  ingAction: 'Guardando...',
                                  hidden: /* yearBookData.isInApproval */ false,
                                },
                              },
                            },
                          },
                          yearbookPDFOptions('coordinator-section'),
                        ],
                      },
                      {
                        // -- School
                        title: 'Nuestros docentes',
                        childBlocks: [
                          {
                            component: 'form-review',
                            settings: {
                              onSubmit: (values: any) => {
                                const data = {
                                  image:
                                    values.inputImg && values.inputImg.length
                                      ? values.inputImg
                                      : null,
                                  content: values.description,
                                };
                                // store.dispatch(new SetSchool(data));
                                dispatchAction('school', data);
                              },
                              fields: {
                                inputImg: {
                                  name: 'school-image',
                                  label: 'Carga de imagen',
                                  value: yearBookData.school.image,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  sizeLimitMb: inputFileSizeLimitMb,
                                  aspectRatio: inputImgAspectRatio,
                                },
                                description: {
                                  label: 'Descripción de escuela',
                                  placeholder: 'Descripción de escuela',
                                  value: yearBookData.school.content,
                                  disabled: /* yearBookData.isInApproval */ false,
                                  maxLength: YearbookConfig.getFormDescriptionLimit(
                                    'school-form',
                                  ),
                                  minLength: YearbookConfig.getFormDescriptionMinLimit(
                                    'school-form',
                                  ),
                                },
                                button: {
                                  text: 'Guardar cambios',
                                  ingAction: 'Guardando...',
                                  hidden: /* yearBookData.isInApproval */ false,
                                },
                              },
                            },
                          },
                          yearbookPDFOptions('school-description-section'),
                          createTitleComponent('Foto grupal'),
                          /*
                          // The "Agrupar grados" button modal code is preserved for future use
                          {
                            component: 'textsbuttons',
                            settings: {
                              action: [
                                {
                                  type: 18,
                                  name: 'Agrupar grados',
                                  extraData: {
                                    sections: yearBookData.sections,
                                    groupedSections: groupPhotoState.groupedSections,
                                  },
                                  onSaveGroupedSections: (groupedSections: string[]) => {
                                    groupPhotoState.groupedSections = groupedSections;
                                  },
                                },
                              ],
                            },
                          },
                          */
                          {
                            component: 'form-review',
                            name: 'group-photo-form',
                            settings: {
                              onSubmit: (values: any) => {
                                const data = {
                                  image:
                                    values.inputImg && values.inputImg.length
                                      ? values.inputImg
                                      : null,
                                  groupedSections: yearBookData.sections.map((s: any) => s.id),
                                };
                                dispatchAction('groupPhoto', data);
                              },
                              fields: {
                                inputImg: {
                                  name: 'group-photo-image',
                                  label: 'Carga de imagen',
                                  value: yearBookData.groupPhoto ? yearBookData.groupPhoto.image : null,
                                  disabled: false,
                                  sizeLimitMb: inputFileSizeLimitMb,
                                  aspectRatio: inputImgAspectRatio,
                                },
                                button: {
                                  text: 'Guardar cambios',
                                  ingAction: 'Guardando...',
                                  hidden: false,
                                },
                              },
                            },
                          },
                          yearbookPDFOptions('group-photo-section'),
                          ...schoolSectionsConfig,
                        ],
                      },
                      {
                        title: 'Lapso 1',
                        childBlocks: lapse1Config,
                      },
                      {
                        title: 'Lapso 2',
                        childBlocks: lapse2Config,
                      },
                      {
                        title: 'Lapso 3',
                        childBlocks: lapse3Config,
                      },
                    ],
                  },
                },
                {
                  component: 'form-review',
                  settings: {
                    onSubmit: (values: any) => {
                      const data = {
                        pecaId: yearBookData.pecaId,
                        userId: yearBookData.userId,
                      };
                      // store.dispatch(new UpdateYearBookRequest(data));
                    },
                    onCancel: () => {
                      store.dispatch(
                        new CancelYearBookRequest({
                          pecaId: yearBookData.pecaId,
                          approvalHistory: yearBookData.approvalHistory,
                        }),
                      );
                    },
                    fields: {
                      button: {
                        text: 'Enviar Solicitud',
                        ingAction: 'Enviando...',
                        isMainBtn: true,
                        hidden: true, // yearBookData.isInApproval || !yearbook_edit
                      },
                      cancelButton: {
                        text: 'Cancelar Solicitud Previa',
                        ingAction: 'Cancelando...',
                        isMainBtn: true,
                        hidden: !yearBookData.isInApproval || !yearbook_delete,
                      },
                    },
                  },
                },
              ],
            },
          ],
        },
      },
    ],
  };

  return YEARBOOK_CONFIG;
}
