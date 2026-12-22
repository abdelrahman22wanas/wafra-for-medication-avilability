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

The source does not say which medicines need a prescription. `requiresPrescription` stays `null`, and the site says "Ask the pharmacist".
