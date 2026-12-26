import "server-only";
import { z } from "zod";
import { zArticle, zCaseStudy, zFaq, zProduct, zService } from "@/server/api/generated/zod.gen";
import articlesEn from "./fixtures/articles.en.json";
import articlesId from "./fixtures/articles.id.json";
import caseStudiesEn from "./fixtures/case-studies.en.json";
import caseStudiesId from "./fixtures/case-studies.id.json";
import faqsEn from "./fixtures/faqs.en.json";
import faqsId from "./fixtures/faqs.id.json";
import productsEn from "./fixtures/products.en.json";
import productsId from "./fixtures/products.id.json";
import servicesEn from "./fixtures/services.en.json";
import servicesId from "./fixtures/services.id.json";

const schema = z.object({
  services: z.array(zService),
  caseStudies: z.array(zCaseStudy),
  articles: z.array(zArticle),
  faqs: z.array(zFaq),
  products: z.array(zProduct),
});

export const fixtures = {
  id: schema.parse({
    services: servicesId,
    caseStudies: caseStudiesId,
    articles: articlesId,
    faqs: faqsId,
    products: productsId,
  }),
  en: schema.parse({
    services: servicesEn,
    caseStudies: caseStudiesEn,
    articles: articlesEn,
    faqs: faqsEn,
    products: productsEn,
  }),
};
