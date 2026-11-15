const allowed =
  /^(?:\/$|\/(?:about|how-it-works|requests)(?:\/[-a-zA-Z0-9]+)?$|\/(?:admin|donor|recipient)(?:\/[-a-zA-Z0-9]+)*$|\/payment\/(?:success|cancel|failure)$)/;
export function safeReturnUrl(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || /[\\\u0000-\u0020]/.test(value))
    return "/";
  try {
    const url = new URL(value, "https://local.invalid");
    if (url.origin !== "https://local.invalid" || !allowed.test(url.pathname))
      return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
export function loginUrl(returnTo: string) {
  return `/login?returnTo=${encodeURIComponent(safeReturnUrl(returnTo))}`;
}
