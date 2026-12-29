export const METADATA = {
  homePage: {
    path: "/",
    title: "AmbLeMa | Ambiente, Lectura y Matemática en escuelas de Venezuela",
    metatags: [
      {
        name: "description",
        content:
          "Herramienta socio-educativa que motiva a docentes y eleva la educación en Ambiente, Lectura y Matemática en escuelas públicas de Venezuela.",
      },
    ],
  },
  aboutUsPage: {
    path: "/nosotros",
    title: "Nosotros | AmbLeMa",
    metatags: [
      {
        name: "description",
        content:
          "Conoce la misión y el método de Fundación AmbLeMa: herramientas prácticas que impulsan la gestión docente y el aprendizaje en escuelas de Venezuela.",
      },
    ],
  },
  sponsorsPage: {
    path: "/padrinos",
    title: "Padrinos | AmbLeMa",
    metatags: [
      {
        name: "description",
        content:
          "Apadrina una escuela pública en Venezuela con AmbLeMa. Empresas, fincas y familias generan inversión social medible en su comunidad.",
      },
    ],
  },
  coordinatorsPage: {
    path: "/coordinadores",
    title: "Coordinadores | AmbLeMa",
    metatags: [
      {
        name: "description",
        content:
          "Sé coordinador AmbLeMa en tu comunidad y acompaña la implementación de Ambiente, Lectura y Matemática en una escuela pública de Venezuela.",
      },
    ],
  },
  schoolsPage: {
    path: "/escuelas",
    title: "Escuelas | AmbLeMa",
    metatags: [
      {
        name: "description",
        content:
          "Explora las escuelas de la red AmbLeMa en Venezuela y conoce cómo postular tu plantel para aplicar nuestra herramienta socio-educativa.",
      },
    ],
  },
  blogPage: {
    path: "/blog",
    title: "Blog | AmbLeMa",
    metatags: [
      {
        name: "description",
        content:
          "Noticias, experiencias y resultados de nuestras escuelas en Ambiente, Lectura, Matemática y Olimpíadas Recreativas en Venezuela.",
      },
    ],
  },
};

export interface PageMetadata {
  path: string;
  title: string;
  metatags: { name?: string; property?: string; content: string }[];
}

/** Convierte una entrada de METADATA en los datos que espera SeoService.setPage */
export function toSeoPage(page: PageMetadata) {
  const description = page.metatags.find((tag) => tag.name === "description");
  return {
    title: page.title,
    description: description ? description.content : "",
    path: page.path,
  };
}
