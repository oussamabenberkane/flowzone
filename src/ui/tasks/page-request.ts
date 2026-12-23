/** Apply a later page only while the first-page identity is still current. */
export async function requestCurrentPage<Base, Page>(
  base: Base,
  current: () => Base,
  load: () => Promise<Page>,
  apply: (page: Page) => void,
  fail: (error: unknown) => void,
): Promise<void> {
  try {
    const page = await load();
    if (current() === base) apply(page);
  } catch (error) {
    if (current() === base) fail(error);
  }
}
