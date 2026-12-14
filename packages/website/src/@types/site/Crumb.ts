/**
 * One step of the breadcrumb trail in the site header.
 * `href` is absent on the last step: the page the reader is on.
 */
export type Crumb = { label: string; href?: string };
