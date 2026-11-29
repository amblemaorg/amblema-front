import { Component, OnInit, AfterViewChecked } from "@angular/core";
import { Router } from "@angular/router";
import { BLOG_COVER_IMAGE } from "./blog-static-content";

@Component({
  selector: "app-blog",
  templateUrl: "./blog.component.html",
  styleUrls: ["./blog.component.scss"],
})
export class BlogComponent implements OnInit {
  isBlogArchive: boolean = true;
  coverData = {
    slides: [
      {
        image: BLOG_COVER_IMAGE,
      },
    ],
  };

  get coverSlides(): { image: string; title: string; description: string }[] {
    if (!this.isBlogArchive) {
      return this.coverData.slides as { image: string; title: string; description: string }[];
    }

    return [
      {
        image: BLOG_COVER_IMAGE,
        title: 'Bienvenidos',
        description:
          'En AmbLeMa valoramos las nuevas ideas en pro de una educación de calidad. En nuestro Blog también compartimos, nuestras experiencias, noticias, innovaciones, actividades y aprendizajes durante la aplicación de la Herramienta Socio-Educativa en todas las escuelas que apoyamos. Cada uno de nuestros actores principales -docentes, padrinos y coordinadores- tienen algo que aportar.',
      },
    ];
  }

  constructor(private router: Router) {}

  ngOnInit() {
    this.isBlogArchive = this.router.url.includes("/blog") && !this.router.url.includes("/post");
  }
}
