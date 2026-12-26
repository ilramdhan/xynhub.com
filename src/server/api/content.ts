import "server-only";
import { cache } from "react";
import type { z } from "zod";
import { ApiError, apiFetch } from "./client";
import type { ListArticlesData, ListCaseStudiesData, Locale } from "./generated";
import {
  zGetArticleResponse,
  zGetCaseStudyResponse,
  zGetServiceResponse,
  zListArticlesResponse,
  zListCaseStudiesResponse,
  zListFaqsResponse,
  zListProductsResponse,
  zListServicesResponse,
  zSlug,
} from "./generated/zod.gen";

// cache() shares one request between generateMetadata and the page.

/** Resolves to null when the slug does not exist in this locale. */
async function getBySlug<T>(
  resource: string,
  schema: z.ZodType<{ data: T }>,
  locale: Locale,
  slug: string,
): Promise<T | null> {
  // Slugs come from the visitor's URL.
  if (!zSlug.safeParse(slug).success) return null;
  try {
    return (await apiFetch(`/${resource}/${slug}`, schema, { query: { locale } })).data;
  } catch (error) {
    if (error instanceof ApiError && error.code === "not_found") return null;
    throw error;
  }
}

export const getServices = cache(
  async (locale: Locale) =>
    (await apiFetch("/services", zListServicesResponse, { query: { locale } })).data,
);

export const getService = cache((locale: Locale, slug: string) =>
  getBySlug("services", zGetServiceResponse, locale, slug),
);

export const getCaseStudies = (
  locale: Locale,
  query: Omit<ListCaseStudiesData["query"], "locale"> = {},
) => apiFetch("/case-studies", zListCaseStudiesResponse, { query: { ...query, locale } });

export const getCaseStudy = cache((locale: Locale, slug: string) =>
  getBySlug("case-studies", zGetCaseStudyResponse, locale, slug),
);

export const getArticles = (
  locale: Locale,
  query: Omit<ListArticlesData["query"], "locale"> = {},
) => apiFetch("/articles", zListArticlesResponse, { query: { ...query, locale } });

export const getArticle = cache((locale: Locale, slug: string) =>
  getBySlug("articles", zGetArticleResponse, locale, slug),
);

export const getFaqs = cache(
  async (locale: Locale) =>
    (await apiFetch("/faqs", zListFaqsResponse, { query: { locale } })).data,
);

export const getProducts = cache(
  async (locale: Locale) =>
    (await apiFetch("/products", zListProductsResponse, { query: { locale } })).data,
);
