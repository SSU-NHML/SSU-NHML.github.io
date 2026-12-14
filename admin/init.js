/* global CMS */
CMS.registerEventListener({
  name: "preSave",
  handler: ({ entry }) => {
    if (entry.get("collection") !== "publications") return;

    const records = entry.getIn(["data", "records"]);
    const seen = new Set();
    records?.forEach((record) => {
      const doi = record.get("id");
      if (typeof doi !== "string" || !/^doi:10\.\d{4,9}\/\S+$/.test(doi)) {
        throw new Error("Enter each DOI in the form doi:10.1234/example.");
      }
      const key = doi.toLowerCase();
      if (seen.has(key)) throw new Error(`Duplicate DOI: ${doi}`);
      seen.add(key);
    });

    // An unchecked “Feature on Home” has the same meaning as an absent key.
    return records && entry.get("data").set("records", records.map((record) =>
      record.get("selected") === false ? record.delete("selected") : record
    ));
  },
});

CMS.init();
