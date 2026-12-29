export default {
  columns: {
    image: {
      title: "Imagen",
      isFilterable: false,
      type: "html",
      valuePrepareFunction: (img) => {
        return `<img src="${img}" width="50" height="50" />`;
      },
    },
  },
  noDataMessage: "No hay registros",
  mode: "external",
  filter: {
    inputClass: "form-control",
  },
  actions: {
    columnTitle: "Acciones",
    add: false,
    edit: false,
    delete: true,
    custom: [{ name: "DELETE", title: '<i class="icon-trash"></i>' }],
  },
  pager: {
    display: true,
    perPage: 5,
  },
  delete: {
    deleteButtonContent: '<i class="ion-trash-a"></i>',
    confirmDelete: true,
  },
};
