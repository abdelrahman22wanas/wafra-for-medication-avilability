# Medicine data

`medicines.json.gz` holds 27,617 products sold in Egyptian pharmacies, including cosmetics and baby milk.

- **Source:** "Egyptian Drug Database (eg-drugs) by Mahmoud Mohamed", https://github.com/mahmoudfalous/eg-drugs, commit `64660b26950a13289d43107a42e4b075bbb73be5`.
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the credit in the site footer and in this file. It covers the data only, not Wafra's code.
- **Changed by Wafra:** yes. An earlier step parsed the list into `drugs_v1.db` (built 2026-12-06), and `build-medicines.ts` makes this file from it.

What `build-medicines.ts` leaves empty instead of guessing:

- **Strength** when the name has more than one dose, such as "250/25 mg". The full name always shows it.
- **Pack size** when the number is millilitres or grams.
- **Barcode** when it is invalid or several products share it.
- **Price** when the source says 0. Prices are for reference and get old.
- **Manufacturer** when the source has none, or only a word such as "company". When the source names a maker and its agent in Egypt, both are kept: "Maker / Agent".

The source does not say which medicines need a prescription. `requiresPrescription` stays `null`, and the site says "Ask the pharmacist".

# Pharmacy data

`matrouh-pharmacies.json` holds the 464 licensed pharmacies of Matrouh governorate, El Alamein included.

- **Source:** "Egyptian Pharmacies Directory (eg-pharmacies)" by mahmoudfalous, https://github.com/mahmoudfalous/eg-pharmacies, commit `e7ef8c2b64fd60b28308a255f9a5788165faa765`, collected from the Egyptian Drug Authority's public directory.
- **License:** the README of the source says [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the credit in the site footer and in this file.
- **Changed by Wafra:** yes. `build-pharmacies.ts` keeps only Matrouh, trims the text and adds the area.

What the list does **not** say, so the site must not either:

- Whether a pharmacy is open today or its license is still valid.
- Its stock, phone number, opening hours or exact position. The map link only searches for the name and address.
- The area, when the address names no town (`null`, "Area not stated").

These pharmacies have not joined Wafra. The ones that did are in the `Pharmacy` table.
