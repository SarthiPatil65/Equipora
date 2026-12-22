import { internalMutation, mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const CATEGORIES_SEED = [
  {
    name: "Syringes",
    slug: "syringes",
    description:
      "Sterile 2-part and 3-part Luer-Lock, Luer-Slip, insulin, tuberculin, and safety syringes.",
    image: "/images/luer-lock-syringe-macro.jpg",
    icon: "Syringe",
    displayOrder: 1,
  },
  {
    name: "CSSD Products",
    slug: "cssd-products",
    description:
      "Autoclave trays, sterilization pouches, Bowie-Dick test packs, chemical indicators, and shelving.",
    image: "/images/cssd-sterilization-tray.jpg",
    icon: "ShieldCheck",
    displayOrder: 2,
  },
  {
    name: "Disposable Consumables",
    slug: "disposable-consumables",
    description:
      "Single-use nitrile gloves, IV cannulas, infusion sets, face masks, catheters, and clinical disposables.",
    image: "/images/nitrile-exam-gloves.jpg",
    icon: "Package",
    displayOrder: 3,
  },
  {
    name: "Hospital Linen",
    slug: "hospital-linen",
    description:
      "Sterile surgical drapes, barrier gowns, ICU bed sheets, draw sheets, blankets, and ward textiles.",
    image: "/images/hospital-linen-drapes.jpg",
    icon: "Layers",
    displayOrder: 4,
  },
  {
    name: "Surgical Equipment",
    slug: "surgical-equipment",
    description:
      "Precision stainless-steel forceps, needle holders, retractors, scissors, and procedure instrument sets.",
    image: "/images/surgical-instruments.jpg",
    icon: "Scissors",
    displayOrder: 5,
  },
] as const;

type SeedProductItem = {
  sku: string;
  name: string;
  moq: string;
  leadTime: string;
  image: string;
  description: string;
};

const PRODUCTS_BY_CATEGORY: Record<string, SeedProductItem[]> = {
  syringes: [
    { sku: "EQ-SYR-01", name: "Sterile 3-Part Luer-Lock Syringe (1 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-01.jpg", description: "High-precision 1 mL 3-part syringe with secure Luer-Lock hub and low dead-space plunger for accurate low-volume dosing." },
    { sku: "EQ-SYR-02", name: "Sterile 3-Part Luer-Lock Syringe (2 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-02.jpg", description: "Medical-grade polypropylene 2 mL Luer-Lock syringe with bold graduation markings and smooth elastomeric gasket." },
    { sku: "EQ-SYR-03", name: "Sterile 3-Part Luer-Lock Syringe (5 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-03.jpg", description: "EO-sterilized 5 mL 3-part syringe designed for leak-free needle connection in general wards and ICUs." },
    { sku: "EQ-SYR-04", name: "Sterile 3-Part Luer-Lock Syringe (10 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-04.jpg", description: "Crystal-clear 10 mL barrel with positive plunger stop to prevent accidental withdrawal during aspiration." },
    { sku: "EQ-SYR-05", name: "Sterile 3-Part Luer-Lock Syringe (20 mL)", moq: "40 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-05.jpg", description: "Large-capacity 20 mL Luer-Lock syringe ideal for IV flush, contrast media, and infusion pump applications." },
    { sku: "EQ-SYR-06", name: "Sterile 3-Part Luer-Lock Syringe (50 mL)", moq: "25 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-06.jpg", description: "Compatible with standard syringe infusion pumps, featuring silicone-lubricated triple-seal plunger." },
    { sku: "EQ-SYR-07", name: "Disposable Luer-Slip Syringe (2 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-07.jpg", description: "Single-use 2 mL centric Luer-Slip syringe packed in tamper-evident blister film for routine injections." },
    { sku: "EQ-SYR-08", name: "Disposable Luer-Slip Syringe (5 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-08.jpg", description: "Pyrogen-free 5 mL Luer-Slip syringe with smooth plunger glide and indelible black graduation scale." },
    { sku: "EQ-SYR-09", name: "Disposable Luer-Slip Syringe (10 mL)", moq: "50 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-09.jpg", description: "Latex-free 10 mL disposable syringe suited for medication reconstitution and diagnostic blood draws." },
    { sku: "EQ-SYR-10", name: "Precision U-40 Insulin Syringe (1 mL)", moq: "60 cartons", leadTime: "4–6 business days", image: "/images/products/eq-syr-10.jpg", description: "Ultra-fine fixed needle U-40 insulin syringe engineered for minimal patient discomfort and exact unit reading." },
    { sku: "EQ-SYR-11", name: "Precision U-100 Insulin Syringe (1 mL)", moq: "60 cartons", leadTime: "4–6 business days", image: "/images/products/eq-syr-11.jpg", description: "Color-coded orange-cap U-100 insulin syringe with zero dead-space integrated needle assembly." },
    { sku: "EQ-SYR-12", name: "Tuberculin Mantoux Syringe (1 mL)", moq: "40 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-12.jpg", description: "Graduated in 0.01 mL increments for accurate intradermal Mantoux testing and allergy skin testing." },
    { sku: "EQ-SYR-13", name: "Auto-Disable Safety Syringe (0.5 mL)", moq: "50 cartons", leadTime: "6–8 business days", image: "/images/products/eq-syr-13.jpg", description: "WHO-compliant auto-disable immunization syringe that permanently locks after a single fixed dose." },
    { sku: "EQ-SYR-14", name: "Auto-Disable Safety Syringe (2 mL)", moq: "50 cartons", leadTime: "6–8 business days", image: "/images/products/eq-syr-14.jpg", description: "Built-in plunger lock prevents reuse and cross-contamination across high-volume vaccination clinics." },
    { sku: "EQ-SYR-15", name: "Catheter Tip Irrigation Syringe (50 mL)", moq: "25 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-15.jpg", description: "Tapered catheter tip 50 mL syringe designed for wound irrigation, bladder washout, and tube feeding." },
    { sku: "EQ-SYR-16", name: "Catheter Tip Irrigation Syringe (60 mL)", moq: "25 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-16.jpg", description: "Heavy-duty 60 mL clear barrel with wide ergonomic finger flanges for controlled one-handed irrigation." },
    { sku: "EQ-SYR-17", name: "Enteral Oral Dosing Syringe (5 mL)", moq: "40 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-17.jpg", description: "Non-Luer oral tip prevents accidental IV connection during pediatric and enteral liquid medication dosing." },
    { sku: "EQ-SYR-18", name: "Enteral Oral Dosing Syringe (10 mL)", moq: "40 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-18.jpg", description: "Clearly labeled 10 mL enteral dosing syringe with tip cap for safe bedside medication administration." },
    { sku: "EQ-SYR-19", name: "Eccentric Tip IV Syringe (20 mL)", moq: "30 cartons", leadTime: "5–7 business days", image: "/images/products/eq-syr-19.jpg", description: "Off-center nozzle enables shallow-angle venipuncture for difficult veins and surface catheter access." },
    { sku: "EQ-SYR-20", name: "Retractable Safety Needle Syringe (5 mL)", moq: "40 cartons", leadTime: "7–10 business days", image: "/images/products/eq-syr-20.jpg", description: "Spring-retractable needle mechanism shields clinicians from needlestick injuries immediately after injection." },
  ],
  "cssd-products": [
    { sku: "EQ-CSSD-01", name: "Perforated Stainless Autoclave Tray (Small)", moq: "10 units", leadTime: "7–10 business days", image: "/images/products/eq-cssd-01.jpg", description: "304-grade stainless steel perforated tray for optimal steam penetration during instrument sterilization cycles." },
    { sku: "EQ-CSSD-02", name: "Perforated Stainless Autoclave Tray (Large)", moq: "10 units", leadTime: "7–10 business days", image: "/images/products/eq-cssd-02.jpg", description: "Full-size surgical instrument tray with folded safety edges and integrated carrying handles for CSSD workflows." },
    { sku: "EQ-CSSD-03", name: "Modular Sterile Storage Wire Shelving Rack", moq: "5 units", leadTime: "10–14 business days", image: "/images/products/eq-cssd-03.jpg", description: "Corrosion-resistant chrome wire shelving that minimizes dust accumulation in clean sterile store rooms." },
    { sku: "EQ-CSSD-04", name: "Self-Seal Sterilization Pouch (90x230 mm)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-cssd-04.jpg", description: "Medical-grade kraft paper and tinted PET film pouch with dual steam and EO chemical indicator strips." },
    { sku: "EQ-CSSD-05", name: "Self-Seal Sterilization Pouch (135x280 mm)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-cssd-05.jpg", description: "Peel-open self-sealing pouch providing a reliable microbial barrier for dental and minor surgery tools." },
    { sku: "EQ-CSSD-06", name: "Flat Sterilization Reel (100 mm x 200 m)", moq: "20 rolls", leadTime: "5–7 business days", image: "/images/products/eq-cssd-06.jpg", description: "Heat-sealable sterilization tubing reel cuttable to custom lengths for long surgical instruments." },
    { sku: "EQ-CSSD-07", name: "Flat Sterilization Reel (200 mm x 200 m)", moq: "20 rolls", leadTime: "5–7 business days", image: "/images/products/eq-cssd-07.jpg", description: "Wide-format sterile barrier reel with reinforced triple-weld side seams to prevent blowout in autoclaves." },
    { sku: "EQ-CSSD-08", name: "Bowie-Dick Daily Autoclave Test Pack", moq: "30 packs", leadTime: "5–7 business days", image: "/images/products/eq-cssd-08.jpg", description: "Ready-to-use ISO 11140-4 test pack verifying air removal and steam penetration in pre-vacuum sterilizers." },
    { sku: "EQ-CSSD-09", name: "Steam Indicator Tape (18 mm x 50 m)", moq: "50 rolls", leadTime: "4–6 business days", image: "/images/products/eq-cssd-09.jpg", description: "Lead-free crepe paper tape showing clear dark color transition after exposure to steam sterilization." },
    { sku: "EQ-CSSD-10", name: "Class 5 Chemical Integrator Strips (250/pk)", moq: "25 packs", leadTime: "5–7 business days", image: "/images/products/eq-cssd-10.jpg", description: "Internal pack monitors correlating directly to biological indicator kill curves for immediate load release." },
    { sku: "EQ-CSSD-11", name: "Class 6 Emulating Indicator Strips (250/pk)", moq: "25 packs", leadTime: "5–7 business days", image: "/images/products/eq-cssd-11.jpg", description: "Cycle-specific emulating strips reacting to time, temperature, and saturated steam inside wrapped trays." },
    { sku: "EQ-CSSD-12", name: "SMS Sterilization Wrap Sheet (60x60 cm)", moq: "20 packs", leadTime: "5–7 business days", image: "/images/products/eq-cssd-12.jpg", description: "Low-lint polypropylene SMS nonwoven wrap offering high tear resistance and bacterial filtration efficiency." },
    { sku: "EQ-CSSD-13", name: "SMS Sterilization Wrap Sheet (90x90 cm)", moq: "20 packs", leadTime: "5–7 business days", image: "/images/products/eq-cssd-13.jpg", description: "Generously sized heavy-duty SMS drape sheet for wrapping large orthopedic and OT procedure sets." },
    { sku: "EQ-CSSD-14", name: "EO Gas Sterilization Indicator Tape", moq: "40 rolls", leadTime: "5–7 business days", image: "/images/products/eq-cssd-14.jpg", description: "Pressure-sensitive sealing tape with EO-reactive stripes that adhere securely to plastic and paper wraps." },
    { sku: "EQ-CSSD-15", name: "Plasma Sterilization Tyvek Roll (150 mm)", moq: "15 rolls", leadTime: "7–10 business days", image: "/images/products/eq-cssd-15.jpg", description: "Low-temperature H2O2 gas plasma compatible Tyvek roll for delicate endoscopes and electronic instruments." },
    { sku: "EQ-CSSD-16", name: "Biological Indicator Vials (Steam 50/box)", moq: "15 boxes", leadTime: "7–10 business days", image: "/images/products/eq-cssd-16.jpg", description: "Self-contained Geobacillus stearothermophilus spore vials for weekly sterilization efficacy verification." },
    { sku: "EQ-CSSD-17", name: "Rigid Anodized Sterilization Container (1/2)", moq: "5 units", leadTime: "10–14 business days", image: "/images/products/eq-cssd-17.jpg", description: "Half-size aluminum rigid container with dual filter retention plates replacing disposable wrap sheets." },
    { sku: "EQ-CSSD-18", name: "Rigid Anodized Sterilization Container (Full)", moq: "5 units", leadTime: "10–14 business days", image: "/images/products/eq-cssd-18.jpg", description: "Stackable full-size autoclave container with tamper-evident security latches and silicone gasket seal." },
    { sku: "EQ-CSSD-19", name: "Instrument Silicone Protection Mat", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-cssd-19.jpg", description: "Heat-resistant raised-finger silicone mat protecting delicate micro-surgical tips inside sterilization trays." },
    { sku: "EQ-CSSD-20", name: "CSSD Transport Closed Wire Basket", moq: "10 units", leadTime: "7–10 business days", image: "/images/products/eq-cssd-20.jpg", description: "Stainless wire transfer basket designed for safe transport of wrapped sterile packs between CSSD and OT." },
  ],
  "disposable-consumables": [
    { sku: "EQ-CON-01", name: "Powder-Free Nitrile Exam Gloves (Small)", moq: "50 boxes", leadTime: "3–5 business days", image: "/images/products/eq-con-01.jpg", description: "Latex-free cobalt blue nitrile gloves with textured fingertips for reliable wet and dry grip." },
    { sku: "EQ-CON-02", name: "Powder-Free Nitrile Exam Gloves (Medium)", moq: "50 boxes", leadTime: "3–5 business days", image: "/images/products/eq-con-02.jpg", description: "AQL 1.5 clinical examination gloves offering strong chemical splash resistance and tactile sensitivity." },
    { sku: "EQ-CON-03", name: "Powder-Free Nitrile Exam Gloves (Large)", moq: "50 boxes", leadTime: "3–5 business days", image: "/images/products/eq-con-03.jpg", description: "Beaded-cuff large nitrile gloves packaged 100 per dispenser box for emergency and ward use." },
    { sku: "EQ-CON-04", name: "Sterile Latex Surgical Gloves (Size 7.0)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-04.jpg", description: "Anatomically shaped sterile surgical gloves with micro-textured palms for precision instrument control." },
    { sku: "EQ-CON-05", name: "Sterile Latex Surgical Gloves (Size 7.5)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-05.jpg", description: "Low-protein double-chlorinated sterile surgical gloves minimizing skin irritation during long procedures." },
    { sku: "EQ-CON-06", name: "IV Cannula with Injection Port (18G)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-06.jpg", description: "Green color-coded 18G radiopaque PTFE cannula with flashback chamber for rapid fluid resuscitation." },
    { sku: "EQ-CON-07", name: "IV Cannula with Injection Port (20G)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-07.jpg", description: "Pink 20G peripheral IV catheter featuring triple-faceted bevel needle for smooth atraumatic insertion." },
    { sku: "EQ-CON-08", name: "IV Cannula with Injection Port (22G)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-08.jpg", description: "Blue 22G winged IV cannula with snap-cap injection port for intermittent antibiotic administration." },
    { sku: "EQ-CON-09", name: "IV Cannula Pediatric (24G)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-09.jpg", description: "Yellow 24G fine-gauge cannula engineered specifically for neonatal, pediatric, and fragile veins." },
    { sku: "EQ-CON-10", name: "Macro-Drip IV Infusion Set (Vented)", moq: "50 cartons", leadTime: "4–6 business days", image: "/images/products/eq-con-10.jpg", description: "DEHP-free gravity infusion set with 20 drops/mL chamber, precision roller clamp, and Y-injection site." },
    { sku: "EQ-CON-11", name: "Micro-Drip IV Infusion Set (Pediatric)", moq: "40 cartons", leadTime: "4–6 business days", image: "/images/products/eq-con-11.jpg", description: "60 drops/mL micro-drip chamber with kink-resistant tubing for controlled pediatric fluid therapy." },
    { sku: "EQ-CON-12", name: "Blood Transfusion Set with Filter", moq: "30 cartons", leadTime: "5–7 business days", image: "/images/products/eq-con-12.jpg", description: "Sterile dual-chamber blood administration set incorporating a 200-micron clot filtration mesh." },
    { sku: "EQ-CON-13", name: "3-Way Stopcock with Extension Line", moq: "40 boxes", leadTime: "5–7 business days", image: "/images/products/eq-con-13.jpg", description: "Lipid-resistant transparent manifold rotating 360 degrees for simultaneous multi-line IV therapy." },
    { sku: "EQ-CON-14", name: "3-Ply Surgical Earloop Face Mask (50/box)", moq: "60 boxes", leadTime: "3–5 business days", image: "/images/products/eq-con-14.jpg", description: "Melt-blown BFE >98% fluid-resistant surgical mask with soft ultrasonic earloops and moldable nose clip." },
    { sku: "EQ-CON-15", name: "N95 Particulate Respirator Mask (20/box)", moq: "40 boxes", leadTime: "4–6 business days", image: "/images/products/eq-con-15.jpg", description: "5-layer cup-shaped particulate respirator providing snug facial seal for airborne isolation precautions." },
    { sku: "EQ-CON-16", name: "Disposable Bouffant Surgical Cap (100/pk)", moq: "50 packs", leadTime: "3–5 business days", image: "/images/products/eq-con-16.jpg", description: "Breathable spunbond polypropylene head cover with gentle elastic band for OT and cleanroom staff." },
    { sku: "EQ-CON-17", name: "Sterile Alcohol Prep Pads (200/box)", moq: "60 boxes", leadTime: "3–5 business days", image: "/images/products/eq-con-17.jpg", description: "Individually foil-wrapped 70% isopropyl alcohol nonwoven swabs for rapid skin antisepsis." },
    { sku: "EQ-CON-18", name: "Closed Urine Drainage Bag (2000 mL)", moq: "30 cartons", leadTime: "5–7 business days", image: "/images/products/eq-con-18.jpg", description: "Anti-reflux chamber urinary bag with T-valve bottom outlet and sturdy bedside hanger hooks." },
    { sku: "EQ-CON-19", name: "Foley Silicone Balloon Catheter (16 Fr)", moq: "30 boxes", leadTime: "5–7 business days", image: "/images/products/eq-con-19.jpg", description: "2-way 100% silicone indwelling Foley catheter reducing encrustation and urethral irritation." },
    { sku: "EQ-CON-20", name: "Disposable Suction Catheter (14 Fr)", moq: "40 boxes", leadTime: "5–7 business days", image: "/images/products/eq-con-20.jpg", description: "Atraumatic rounded-tip PVC suction catheter with thumb control valve for airway clearance." },
  ],
  "hospital-linen": [
    { sku: "EQ-LIN-01", name: "Cotton Hospital Bed Sheet (Single, White)", moq: "30 sets", leadTime: "6–8 business days", image: "/images/products/eq-lin-01.jpg", description: "100% breathable combed cotton flat bed sheet engineered to withstand repeated industrial laundering." },
    { sku: "EQ-LIN-02", name: "Cotton Hospital Bed Sheet (ICU Blue)", moq: "30 sets", leadTime: "6–8 business days", image: "/images/products/eq-lin-02.jpg", description: "Colorfast hospital-blue ward sheet with reinforced double-stitched hems for high-turnover ICU beds." },
    { sku: "EQ-LIN-03", name: "Fitted ICU Mattress Cover (Waterproof)", moq: "25 units", leadTime: "6–8 business days", image: "/images/products/eq-lin-03.jpg", description: "Breathable PU-coated fluid-barrier mattress protector compatible with routine disinfectant wipe-downs." },
    { sku: "EQ-LIN-04", name: "Reusable Cotton Draw Sheet (100x150 cm)", moq: "40 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-04.jpg", description: "Heavyweight twill weave positioning sheet aiding safe patient turning and mattress protection." },
    { sku: "EQ-LIN-05", name: "Cotton Hospital Pillow Cover (Standard)", moq: "50 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-05.jpg", description: "Envelope-closure institutional pillowcase woven for softness and durability across autoclave washes." },
    { sku: "EQ-LIN-06", name: "Reinforced Sterile Surgical Gown (Large)", moq: "30 packs", leadTime: "5–7 business days", image: "/images/products/eq-lin-06.jpg", description: "AAMI Level 3 SMS surgical gown with fluid-resistant chest and sleeve reinforcement plus hand towel." },
    { sku: "EQ-LIN-07", name: "Reinforced Sterile Surgical Gown (XL)", moq: "30 packs", leadTime: "5–7 business days", image: "/images/products/eq-lin-07.jpg", description: "Extra-large sterile barrier gown with knitted cuffs and secure wrap-around tie belt." },
    { sku: "EQ-LIN-08", name: "Reusable OT Surgeon Scrub Suit (Green)", moq: "25 sets", leadTime: "7–10 business days", image: "/images/products/eq-lin-08.jpg", description: "Classic surgical-green poly-cotton scrub top and drawstring trouser set resistant to fading." },
    { sku: "EQ-LIN-09", name: "Reusable OT Surgeon Scrub Suit (Navy)", moq: "25 sets", leadTime: "7–10 business days", image: "/images/products/eq-lin-09.jpg", description: "Tailored navy clinical scrub uniform with triple utility pockets designed for long hospital shifts." },
    { sku: "EQ-LIN-10", name: "Patient Hospital Tie-Back Gown (Printed)", moq: "40 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-10.jpg", description: "Modesty-cut soft cotton patient gown with overlapping back panel and durable neck and waist ties." },
    { sku: "EQ-LIN-11", name: "Disposable Isolation Gown (Fluid Resistant)", moq: "40 packs", leadTime: "4–6 business days", image: "/images/products/eq-lin-11.jpg", description: "Single-use PE-coated SMS isolation gown with elastic wrists for infectious disease precaution zones." },
    { sku: "EQ-LIN-12", name: "General Surgery OT Drape Pack (Sterile)", moq: "20 packs", leadTime: "6–8 business days", image: "/images/products/eq-lin-12.jpg", description: "All-in-one sterile operating theatre drape kit with adhesive incise zone and fluid collection pouches." },
    { sku: "EQ-LIN-13", name: "Orthopedic Extremity Drape Sheet", moq: "20 packs", leadTime: "6–8 business days", image: "/images/products/eq-lin-13.jpg", description: "Heavy-duty reinforced limb drape featuring an elastomeric fenestration for orthopedic surgeries." },
    { sku: "EQ-LIN-14", name: "Fenestrated Cotton Eye Drape (Green)", moq: "30 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-14.jpg", description: "Low-glare matte green surgical eye sheet with precision center aperture for ophthalmic procedures." },
    { sku: "EQ-LIN-15", name: "Mayo Stand Instrument Cover (Sterile)", moq: "40 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-15.jpg", description: "Reinforced telescoping sterile sleeve covering Mayo instrument trays during aseptic OT setup." },
    { sku: "EQ-LIN-16", name: "Thermal Fleece Ward Blanket (Washable)", moq: "25 units", leadTime: "7–10 business days", image: "/images/products/eq-lin-16.jpg", description: "Lightweight warmth-retaining hospital blanket tailored for post-op recovery and dialysis units." },
    { sku: "EQ-LIN-17", name: "Surgical Hand Towel (Lint-Free Cotton)", moq: "50 units", leadTime: "5–7 business days", image: "/images/products/eq-lin-17.jpg", description: "Highly absorbent low-lint huck towel designed for sterile surgical scrub drying prior to gowning." },
    { sku: "EQ-LIN-18", name: "Absorbent Underpad Sheet (60x90 cm)", moq: "40 packs", leadTime: "4–6 business days", image: "/images/products/eq-lin-18.jpg", description: "Multi-layer fluff-pulp disposable bed pad with waterproof backing for rapid fluid containment." },
    { sku: "EQ-LIN-19", name: "Maternity Delivery Drape Sheet Set", moq: "20 packs", leadTime: "6–8 business days", image: "/images/products/eq-lin-19.jpg", description: "Dedicated labour and delivery sterile drape bundle with graduated blood-loss collection pouch." },
    { sku: "EQ-LIN-20", name: "OT Trolley Cover Sheet (Green Cotton)", moq: "30 units", leadTime: "6–8 business days", image: "/images/products/eq-lin-20.jpg", description: "Double-layer autoclavable green cotton sheet sized for standard stainless surgical trolleys." },
  ],
  "surgical-equipment": [
    { sku: "EQ-SUR-01", name: "General Surgery 9-Piece Instrument Kit", moq: "10 kits", leadTime: "7–10 business days", image: "/images/products/eq-sur-01.jpg", description: "Complete 410/304 surgical stainless steel kit containing forceps, scissors, needle holder, and retractors." },
    { sku: "EQ-SUR-02", name: "Mayo-Hegar Needle Holder (16 cm)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-02.jpg", description: "Cross-serrated jaw needle driver with multi-step ratchet lock ensuring firm grip on suture needles." },
    { sku: "EQ-SUR-03", name: "Metzenbaum Dissecting Scissors (Curved)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-03.jpg", description: "Slender curved blunt-tip dissecting scissors crafted for delicate soft tissue undermining." },
    { sku: "EQ-SUR-04", name: "Mayo Operating Scissors (Straight, 17 cm)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-04.jpg", description: "Heavy-duty straight utility scissors ideal for cutting heavy fascia, dressings, and sutures." },
    { sku: "EQ-SUR-05", name: "Adson Tissue Forceps (1x2 Teeth)", moq: "25 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-05.jpg", description: "Fine-tip thumb forceps with interlocking 1x2 teeth for atraumatic grasping during wound closure." },
    { sku: "EQ-SUR-06", name: "Allis Tissue Grasping Forceps (15 cm)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-06.jpg", description: "Ratchet-locked 4x5 toothed tissue clamp providing secure hold on tough fibrous tissue and fascia." },
    { sku: "EQ-SUR-07", name: "Kelly Hemostatic Forceps (Curved, 14 cm)", moq: "25 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-07.jpg", description: "Half-serrated curved artery clamp for reliable clamping of medium blood vessels and tissue pedicles." },
    { sku: "EQ-SUR-08", name: "Mosquito Artery Forceps (Straight, 12 cm)", moq: "25 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-08.jpg", description: "Ultra-fine straight hemostat built for precise control of small superficial bleeding vessels." },
    { sku: "EQ-SUR-09", name: "Babcock Intestinal Forceps (16 cm)", moq: "15 units", leadTime: "6–8 business days", image: "/images/products/eq-sur-09.jpg", description: "Non-perforating fenestrated triangular jaw clamp suited for delicate bowel and tubular organs." },
    { sku: "EQ-SUR-10", name: "Backhaus Towel Clamp (13 cm)", moq: "30 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-10.jpg", description: "Sharp-tip perforating ratchet clamp holding surgical drapes and suction tubing firmly in place." },
    { sku: "EQ-SUR-11", name: "Sponge Holding Forceps (Foerster, 24 cm)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-11.jpg", description: "Long ring-jawed forceps for sterile surgical skin prep and deep-cavity swabbing procedures." },
    { sku: "EQ-SUR-12", name: "Langenbeck Right-Angle Retractor", moq: "15 units", leadTime: "6–8 business days", image: "/images/products/eq-sur-12.jpg", description: "Ergonomic handheld L-shaped retractor offering clear surgical field exposure during minor operations." },
    { sku: "EQ-SUR-13", name: "Balfour Self-Retaining Abdominal Retractor", moq: "5 units", leadTime: "10–14 business days", image: "/images/products/eq-sur-13.jpg", description: "Heavy-duty frame retractor with center bladder blade maintaining wide abdominal wall separation." },
    { sku: "EQ-SUR-14", name: "Scalpel Handle #3 (Stainless Steel)", moq: "30 units", leadTime: "4–6 business days", image: "/images/products/eq-sur-14.jpg", description: "Balanced satin-finish handle with metric scale compatible with sterile blades #10 through #15C." },
    { sku: "EQ-SUR-15", name: "Scalpel Handle #4 (Stainless Steel)", moq: "30 units", leadTime: "4–6 business days", image: "/images/products/eq-sur-15.jpg", description: "Wide-tang surgical knife handle designed for larger orthopedic and general incision blades #20–#24." },
    { sku: "EQ-SUR-16", name: "Sterile Carbon Steel Surgical Blades (#15)", moq: "50 boxes", leadTime: "4–6 business days", image: "/images/products/eq-sur-16.jpg", description: "Gamma-sterilized individually foil-packed #15 precision curved blades (100 per box)." },
    { sku: "EQ-SUR-17", name: "Stainless Dressing Drum (11x9 inch)", moq: "10 units", leadTime: "7–10 business days", image: "/images/products/eq-sur-17.jpg", description: "Seamless stainless steel sterilizing drum with sliding perforated band for gauze and dressings." },
    { sku: "EQ-SUR-18", name: "Kidney Dish Stainless Steel (10 inch)", moq: "20 units", leadTime: "5–7 business days", image: "/images/products/eq-sur-18.jpg", description: "Autoclavable curved emesis basin holding soiled dressings, sharps, and bedside surgical waste." },
    { sku: "EQ-SUR-19", name: "Suture Removal Instrument Kit (Sterile)", moq: "30 kits", leadTime: "5–7 business days", image: "/images/products/eq-sur-19.jpg", description: "Ready-to-use sterile pack containing Littauer scissors, thumb forceps, and gauze swabs." },
    { sku: "EQ-SUR-20", name: "Minor Procedure Dressing Kit (5-Piece)", moq: "25 kits", leadTime: "5–7 business days", image: "/images/products/eq-sur-20.jpg", description: "Compact wound care set designed for outpatient clinics, emergency rooms, and dressing wards." },
  ],
};

function toSlug(name: string, sku: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base}-${sku.toLowerCase()}`;
}

/**
 * Resets all previous categories, products, and branch/manager inventory data,
 * then seeds ONLY Super Admin's master catalog:
 * - 5 global categories (no regionId)
 * - 20 global products per category = 100 products total (with real images & descriptions)
 * - ZERO stock / branchInventory records on Admin or Manager side
 */
export const seedFullCatalogAndStock = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // 1. Delete all earlier manager/branch stock data
    const oldInventory = await ctx.db.query("branchInventory").collect();
    for (const row of oldInventory) {
      await ctx.db.delete("branchInventory", row._id);
    }

    const oldMovements = await ctx.db.query("stockMovements").collect();
    for (const row of oldMovements) {
      await ctx.db.delete("stockMovements", row._id);
    }

    // 2. Delete all earlier products (both global and manager/branch-scoped)
    const oldProducts = await ctx.db.query("products").collect();
    for (const row of oldProducts) {
      await ctx.db.delete("products", row._id);
    }

    // 3. Delete all earlier categories (both global and manager/branch-scoped)
    const oldCategories = await ctx.db.query("categories").collect();
    for (const row of oldCategories) {
      await ctx.db.delete("categories", row._id);
    }

    // 4. Insert the 5 global categories (Super Admin master catalog only)
    const categoryIdBySlug = new Map<string, Id<"categories">>();
    for (const cat of CATEGORIES_SEED) {
      const id = await ctx.db.insert("categories", {
        ...cat,
        visible: true,
        updatedAt: now,
      });
      categoryIdBySlug.set(cat.slug, id);
    }

    // 5. Insert 20 global products inside each category (100 products total, NO stock)
    let createdProducts = 0;
    for (const cat of CATEGORIES_SEED) {
      const categoryId = categoryIdBySlug.get(cat.slug)!;
      const items = PRODUCTS_BY_CATEGORY[cat.slug] ?? [];

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        const slug = toSlug(item.name, item.sku);

        await ctx.db.insert("products", {
          sku: item.sku,
          name: item.name,
          slug,
          categoryId,
          shortDescription: item.description,
          description: `${item.description} Supplied by Equipora under ISO 13485 quality controls for institutional hospital, clinic, and pharmacy procurement.`,
          images: [item.image],
          specifications: [
            { label: "SKU Code", value: item.sku },
            { label: "Category", value: cat.name },
            { label: "Quality Standard", value: "ISO 13485 / CE Certified" },
            { label: "Supply Mode", value: "Institutional B2B Bulk" },
          ],
          complianceBadges: ["ISO 13485", "CE Marked"],
          moq: item.moq,
          leadTime: item.leadTime,
          status: "published",
          outOfStock: false,
          featured: idx < 2,
          createdAt: now,
          updatedAt: now,
        });
        createdProducts += 1;
      }
    }

    return {
      ok: true,
      deletedCategories: oldCategories.length,
      deletedProducts: oldProducts.length,
      deletedInventory: oldInventory.length,
      deletedMovements: oldMovements.length,
      createdCategories: CATEGORIES_SEED.length,
      createdProducts,
      totalProducts: createdProducts,
    };
  },
});

const FALLBACK_IMAGE_MAP: Record<string, string> = {
  "/images/syringe-3part.jpg": "/images/luer-lock-syringe-macro.jpg",
  "/images/cssd-tray-blue.jpg": "/images/cssd-sterilization-tray.jpg",
  "/images/nitrile-gloves.jpg": "/images/nitrile-exam-gloves.jpg",
  "/images/hospital-linen.jpg": "/images/hospital-linen-drapes.jpg",
  "/images/surgical-instruments-kit.jpg": "/images/surgical-instruments.jpg",
};

/**
 * Non-destructive patch: updates category and product image paths in place
 * to match files in /public/images/ without deleting inventory or IDs.
 */
export const syncProductImages = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const catImageBySlug = new Map<string, string>(
      CATEGORIES_SEED.map((c) => [c.slug, c.image])
    );
    const productImageBySku = new Map<string, string>();
    for (const items of Object.values(PRODUCTS_BY_CATEGORY)) {
      for (const item of items) {
        productImageBySku.set(item.sku, item.image);
      }
    }

    let updatedCategories = 0;
    const categories = await ctx.db.query("categories").collect();
    for (const cat of categories) {
      const nextImage =
        catImageBySlug.get(cat.slug) ?? FALLBACK_IMAGE_MAP[cat.image];
      if (nextImage && nextImage !== cat.image) {
        await ctx.db.patch("categories", cat._id, {
          image: nextImage,
          updatedAt: now,
        });
        updatedCategories += 1;
      }
    }

    let updatedProducts = 0;
    const products = await ctx.db.query("products").collect();
    for (const prod of products) {
      const bySku = productImageBySku.get(prod.sku);
      const nextImages = bySku
        ? [bySku]
        : prod.images.map((img) => FALLBACK_IMAGE_MAP[img] ?? img);
      const changed =
        nextImages.length !== prod.images.length ||
        nextImages.some((img, i) => img !== prod.images[i]);
      if (changed) {
        await ctx.db.patch("products", prod._id, {
          images: nextImages,
          updatedAt: now,
        });
        updatedProducts += 1;
      }
    }

    return {
      ok: true,
      updatedCategories,
      updatedProducts,
      totalCategories: categories.length,
      totalProducts: products.length,
    };
  },
});

const FIVE_BY_FIVE_IMAGES: Record<string, string> = {
  // Syringes (5 studio-lit generated images)
  "EQ-SYR-01": "/images/products/eq-syr-01.jpg",
  "EQ-SYR-02": "/images/products/eq-syr-02.jpg",
  "EQ-SYR-03": "/images/products/eq-syr-03.jpg",
  "EQ-SYR-04": "/images/products/eq-syr-04.jpg",
  "EQ-SYR-06": "/images/products/eq-syr-06.jpg",
  // CSSD Products (5 unique verified images)
  "EQ-CSSD-01": "/images/cssd-sterilization-tray.jpg",
  "EQ-CSSD-02": "/images/products/eq-cssd-01.jpg",
  "EQ-CSSD-03": "/images/products/eq-cssd-03.jpg",
  "EQ-CSSD-05": "/images/products/eq-cssd-05.jpg",
  "EQ-CSSD-09": "/images/products/eq-cssd-09.jpg",
  // Disposable Consumables (5 unique verified images)
  "EQ-CON-01": "/images/nitrile-exam-gloves.jpg",
  "EQ-CON-02": "/images/products/eq-con-01.jpg",
  "EQ-CON-05": "/images/products/eq-con-05.jpg",
  "EQ-CON-10": "/images/iv-infusion-set.jpg",
  "EQ-CON-15": "/images/products/eq-con-15.jpg",
  // Hospital Linen (5 unique verified images)
  "EQ-LIN-01": "/images/products/eq-lin-01.jpg",
  "EQ-LIN-02": "/images/products/eq-lin-02.jpg",
  "EQ-LIN-04": "/images/products/eq-lin-04.jpg",
  "EQ-LIN-12": "/images/hospital-linen-drapes.jpg",
  "EQ-LIN-20": "/images/products/eq-lin-20.jpg",
  // Surgical Equipment (5 unique verified images)
  "EQ-SUR-01": "/images/surgical-instruments.jpg",
  "EQ-SUR-03": "/images/products/eq-sur-03.jpg",
  "EQ-SUR-05": "/images/products/eq-sur-05.jpg",
  "EQ-SUR-13": "/images/products/eq-sur-13.jpg",
  "EQ-SUR-18": "/images/products/eq-sur-18.jpg",
};

const FIVE_BY_FIVE_SKUS = new Set(Object.keys(FIVE_BY_FIVE_IMAGES));

/**
 * Replaces the catalog with 5 clean global categories and exactly 5 curated
 * products per category (25 products total), each with its own unique image
 * and detailed description.
 */
export const seedFiveByFiveCatalog = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Clear old products and categories so the catalog contains strictly 5 × 5 = 25 items
    const oldProducts = await ctx.db.query("products").collect();
    for (const row of oldProducts) {
      await ctx.db.delete("products", row._id);
    }

    const oldCategories = await ctx.db.query("categories").collect();
    for (const row of oldCategories) {
      await ctx.db.delete("categories", row._id);
    }

    // Remove orphaned inventory rows pointing to deleted products
    const oldInventory = await ctx.db.query("branchInventory").collect();
    for (const row of oldInventory) {
      await ctx.db.delete("branchInventory", row._id);
    }

    // Insert the 5 global categories
    const categoryIdBySlug = new Map<string, Id<"categories">>();
    for (const cat of CATEGORIES_SEED) {
      const id = await ctx.db.insert("categories", {
        ...cat,
        visible: true,
        updatedAt: now,
      });
      categoryIdBySlug.set(cat.slug, id);
    }

    // Insert exactly 5 curated products per category (25 total)
    let createdProducts = 0;
    for (const cat of CATEGORIES_SEED) {
      const categoryId = categoryIdBySlug.get(cat.slug)!;
      const items = (PRODUCTS_BY_CATEGORY[cat.slug] ?? []).filter((item) =>
        FIVE_BY_FIVE_SKUS.has(item.sku)
      );

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        const slug = toSlug(item.name, item.sku);
        const image = FIVE_BY_FIVE_IMAGES[item.sku];

        await ctx.db.insert("products", {
          sku: item.sku,
          name: item.name,
          slug,
          categoryId,
          shortDescription: item.description,
          description: `${item.description} Supplied by Equipora under ISO 13485 quality controls for institutional hospital, clinic, and pharmacy procurement.`,
          images: [image],
          specifications: [
            { label: "SKU Code", value: item.sku },
            { label: "Category", value: cat.name },
            { label: "Quality Standard", value: "ISO 13485 / CE Certified" },
            { label: "Supply Mode", value: "Institutional B2B Bulk" },
          ],
          complianceBadges: ["ISO 13485", "CE Marked"],
          moq: item.moq,
          leadTime: item.leadTime,
          status: "published",
          outOfStock: false,
          featured: idx < 2,
          createdAt: now,
          updatedAt: now,
        });
        createdProducts += 1;
      }
    }

    return {
      ok: true,
      deletedCategories: oldCategories.length,
      deletedProducts: oldProducts.length,
      deletedInventory: oldInventory.length,
      createdCategories: CATEGORIES_SEED.length,
      createdProducts,
    };
  },
});

const CATALOGUES_SEED = [
  {
    title: "Equipora 2027 Master Procurement Catalogue",
    description:
      "Complete institutional B2B reference covering all 5 Equipora divisions — Syringes, CSSD Products, Disposable Consumables, Hospital Linen, and Surgical Equipment.",
    categorySlug: null,
    categoryLabel: "All Divisions",
    version: "v3.2",
    year: 2027,
    pageCount: 48,
    fileSize: "8.4 MB",
    fileName: "Equipora-Master-Catalogue-2027.pdf",
  },
  {
    title: "Syringes & Injection Systems Guide",
    description:
      "Technical specifications, EO sterilization data, graduation tolerances, and carton MOQs for sterile 3-part Luer-Lock syringes (1 mL to 50 mL).",
    categorySlug: "syringes",
    categoryLabel: "Syringes",
    version: "v2.1",
    year: 2027,
    pageCount: 16,
    fileSize: "3.2 MB",
    fileName: "Equipora-Syringes-Guide-2027.pdf",
  },
  {
    title: "CSSD Sterilization & Autoclave Handbook",
    description:
      "Central sterile services trays, wire shelving, self-seal sterilization pouches, and steam indicator tape procurement specs.",
    categorySlug: "cssd-products",
    categoryLabel: "CSSD Products",
    version: "v2.0",
    year: 2027,
    pageCount: 22,
    fileSize: "4.6 MB",
    fileName: "Equipora-CSSD-Handbook-2027.pdf",
  },
  {
    title: "Disposable Consumables & PPE Spec Book",
    description:
      "Powder-free nitrile examination gloves, sterile surgical gloves, macro-drip IV infusion sets, and N95 particulate respirators.",
    categorySlug: "disposable-consumables",
    categoryLabel: "Disposable Consumables",
    version: "v1.8",
    year: 2027,
    pageCount: 18,
    fileSize: "3.8 MB",
    fileName: "Equipora-Consumables-Spec-2027.pdf",
  },
  {
    title: "Hospital Linen & OT Drapes Brochure",
    description:
      "Launderable cotton hospital bed sheets, ICU draw sheets, sterile OT drape packs, and green cotton trolley covers.",
    categorySlug: "hospital-linen",
    categoryLabel: "Hospital Linen",
    version: "v1.5",
    year: 2027,
    pageCount: 14,
    fileSize: "2.9 MB",
    fileName: "Equipora-Hospital-Linen-2027.pdf",
  },
  {
    title: "Surgical Instruments Reference Catalogue",
    description:
      "ISO 13485 stainless-steel general surgery kits, Metzenbaum scissors, Adson forceps, Balfour retractors, and kidney dishes.",
    categorySlug: "surgical-equipment",
    categoryLabel: "Surgical Equipment",
    version: "v2.4",
    year: 2027,
    pageCount: 26,
    fileSize: "5.4 MB",
    fileName: "Equipora-Surgical-Equipment-2027.pdf",
  },
] as const;

/**
 * Seeds 6 real catalogue records linked to the live Convex categories table.
 * Idempotent: skips entries whose fileName already exists.
 */
export const seedCatalogues = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const categories = await ctx.db.query("categories").collect();
    const catIdBySlug = new Map<string, Id<"categories">>(
      categories.map((c) => [c.slug, c._id])
    );

    const existing = await ctx.db.query("catalogues").collect();
    const existingFiles = new Set(existing.map((d) => d.fileName));

    let created = 0;
    for (let i = 0; i < CATALOGUES_SEED.length; i++) {
      const doc = CATALOGUES_SEED[i];
      if (existingFiles.has(doc.fileName)) continue;

      const categoryId = doc.categorySlug
        ? catIdBySlug.get(doc.categorySlug)
        : undefined;

      await ctx.db.insert("catalogues", {
        title: doc.title,
        description: doc.description,
        categoryId,
        categoryLabel: doc.categoryLabel,
        version: doc.version,
        year: doc.year,
        pageCount: doc.pageCount,
        fileSize: doc.fileSize,
        fileName: doc.fileName,
        downloadUrl: `/catalogues/${doc.fileName}`,
        downloads: 0,
        uploadedAt: now - i * 60_000,
      });
      created += 1;
    }

    return { ok: true, created, totalExisting: existing.length + created };
  },
});
