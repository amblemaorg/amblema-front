import { Component, OnInit } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { Store } from "@ngxs/store";
import { BLOG_COVER_IMAGE } from "./blog-static-content";
import { WebBlogPage } from "src/app/models/web/blog.model";
import { WebContentService } from "src/app/services/web/web-content.service";
import { ApiWebContentService } from "src/app/services/web/api-web-content.service";
import { environment } from "src/environments/environment";
import { SetIsLoadingPage } from "src/app/store/actions/web/web.actions";

@Component({
    selector: "app-blog",
    templateUrl: "./blog.component.html",
    styleUrls: ["./blog.component.scss"],
    standalone: false
})
export class BlogComponent implements OnInit {
  isBlogArchive: boolean = true;
  blogPage: WebBlogPage["blogPage"] = {
    backgroundImage: "",
    title: "",
    description: "",
  };
  coverData: {
    slides: { image: string; title?: string; description?: string }[];
  } = { slides: [] };
  blogPageService: WebContentService;
  BLOG_PAGE_PATH = "webcontent?page=blogPage";

  get coverSlides(): { image: string; title: string; description: string }[] {
    if (!this.isBlogArchive) {
      return [{ image: this.coverImage, title: "", description: "" }];
    }

    return this.coverData.slides as {
      image: string;
      title: string;
      description: string;
    }[];
  }

  get coverImage(): string {
    return this.blogPage.backgroundImage || BLOG_COVER_IMAGE;
  }

  constructor(
    private router: Router,
    private http: HttpClient,
    private store: Store
  ) {}

  ngOnInit() {
    this.isBlogArchive =
      this.router.url.includes("/blog") &&
      !this.router.url.includes("/post");
    this.setApiService();
    this.getBlogPageData();
  }

  setApiService() {
    const service = new ApiWebContentService(this.http);
    service.setBaseUrl(environment.baseUrl);
    service.setResourcePath(this.BLOG_PAGE_PATH);
    this.blogPageService = service;
  }

  getBlogPageData() {
    this.blogPageService.getWebContent().subscribe(
      (data: WebBlogPage) => {
        this.blogPage = data.blogPage || this.blogPage;
        this.coverData.slides = [
          {
            image: this.coverImage,
            title: this.blogPage.title,
            description: this.blogPage.description,
          },
        ];
        this.preloadImages(this.coverImage).then(() => {
          this.store.dispatch([new SetIsLoadingPage(false)]);
        });
      },
      (error) => {
        this.store.dispatch([new SetIsLoadingPage(false)]);
      }
    );
  }

  preloadImages(images: any, timeoutMs: number = 3000): Promise<any> {
    if (typeof window === "undefined" || typeof Image === "undefined") {
      return Promise.resolve();
    }
    const flatList: string[] = Array.isArray(images)
      ? images.reduce((acc, val) => acc.concat(val), [])
      : [images];
    const validImages = flatList.filter((src) => typeof src === "string" && !!src);
    if (validImages.length === 0) {
      return Promise.resolve();
    }
    const loadPromise = Promise.all(
      validImages.map((src: string) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(true);
          img.src = src;
        });
      })
    );
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    return Promise.race([loadPromise, timeoutPromise]);
  }
}
