# VietSource Global — Master Data Architecture (V5.6)

- **Source Module**: `src/data/vietnamMasterData.ts`
- **Data Provenance**: Public industry reference taxonomy (`reference`). Contains **zero fabricated verified businesses, certificates, reviews, or actual transaction volumes**.

## 18 Structured Vietnam Export Industries

1. `IND-01` Agriculture (`agriculture`)
2. `IND-02` Coffee and Tea (`coffee_tea`)
3. `IND-03` Food and Beverages (`food_beverages`)
4. `IND-04` Seafood (`seafood`)
5. `IND-05` Rice and Grains (`rice_grains`)
6. `IND-06` Spices (`spices`)
7. `IND-07` Furniture and Wood Products (`furniture_wood`)
8. `IND-08` Textiles and Garments (`textiles_garments`)
9. `IND-09` Footwear (`footwear`)
10. `IND-10` Packaging (`packaging`)
11. `IND-11` Handicrafts (`handicrafts`)
12. `IND-12` Cosmetics and Personal Care (`cosmetics_personal_care`)
13. `IND-13` Industrial Equipment (`industrial_equipment`)
14. `IND-14` Construction Materials (`construction_materials`)
15. `IND-15` Electronics (`electronics`)
16. `IND-16` Renewable Energy (`renewable_energy`)
17. `IND-17` Office and Business Supplies (`office_business_supplies`)
18. `IND-18` OEM / ODM Manufacturing (`oem_odm_manufacturing`)

## Reusable Reference Lists

- Units of Measure (`MASTER_UNITS_OF_MEASURE`)
- Incoterms (`MASTER_INCOTERMS`: EXW, FOB, CIF, DDP)
- Export Markets (`MASTER_EXPORT_MARKETS`)
- Packaging Options (`MASTER_PACKAGING_OPTIONS`)
- OEM/ODM Requirements (`MASTER_OEM_REQUIREMENTS`)
- Certifications (`MASTER_CERTIFICATIONS`)
- Trade Service Categories (`MASTER_TRADE_SERVICE_CATEGORIES` — 19 groups)

## Authorized CSV Import & Rollback

- Module: `src/lib/csvImporter.ts` and `src/components/CsvImportTool.tsx`
- Safeguards: RFC-4180 quote parsing, spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`), required field & numeric range validation, SKU deduplication, dry-run preview before commit, and in-memory rollback snapshot stack.
