export async function fetchAllTransactions(fetchPage, { pageSize = 100 } = {}) {
  if (typeof fetchPage !== "function") {
    throw new TypeError("A transaction page loader is required.");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new RangeError("Page size must be a whole number from 1 to 100.");
  }

  const transactions = [];
  for (let offset = 0; offset <= 100000; offset += pageSize) {
    const result = await fetchPage({ limit: pageSize, offset });
    const page = result?.transactions;
    if (!Array.isArray(page)) {
      throw new TypeError("The transaction API returned an invalid page.");
    }

    transactions.push(...page);
    if (page.length < pageSize) return transactions;
  }

  throw new RangeError("The transaction export exceeds the supported pagination limit.");
}
