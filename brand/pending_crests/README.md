NFL-style crests for the 32-team league. Alex chose to keep the half-colored circle logos for all 32 teams (Dec 19); crests are kept in logos/ but not shown (PRO_CRESTS_READY is empty).
Live (listed in PRO_CRESTS_READY in src/core.js): BUF MIA NWE NYA BAL CIN CLE PIT HOU IND JAX TEN DEN KAN LVG LAA DAL NYN PHI CHI SFO.
Still to make (these show the half-and-half circle until then): WAS Generals, DET Cougars, GBY Haulers, MIN Norsemen,
ATL Peregrines, CAR Wildcats, NOR Crusaders, TBY Corsairs, ARI Redbirds, LAN Bighorns, SEA Ospreys.
Colors = the team's colors in PRO_TEAMS (real NFL colors). Prompt that works (Hugging Face Z-Image or Canva generate-image):
"Professional sports team mascot logo, thick black outlines, bold flat vector colors with cel shading: <mascot>, inside a
<shape> badge with a thick outline and inner ring. Colors: <colors>. Centered, no text, plain white background."
Cut with brand/cut_logo.py into logos/<ABBR>.webp, then add the abbr to PRO_CRESTS_READY.
