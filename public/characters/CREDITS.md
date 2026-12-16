# Personaje și animații

Toate de la [Quaternius](https://quaternius.com), sub licența CC0 (domeniu public):

- **Universal Base Characters [Standard]**: corpurile (bărbat, femeie), frizurile, sprâncenele, barba.
- **Universal Animation Library [Standard]**: animațiile (mers, alergat, ghemuit, lanternă, înot, căzut).

Pregătite pentru web: texturi micșorate (1024 px), compresie meshopt, doar animațiile folosite în joc,
fără animațiile degetelor. `regions_male.png` și `regions_female.png` sunt calculate din greutățile
oaselor: arată pe ce parte a texturii cade bluza, pantalonii, încălțările.

`top_hoodie_*.glb`, `top_zipup_*.glb`, `top_jacket_*.glb`, `top_tshirt_*.glb`, `top_longsleeve_*.glb`, `top_tank_*.glb`
(hanoracul, hanoracul cu fermoar, geaca, tricoul, bluza cu mânecă lungă, maioul) sunt făcute de noi,
din corpurile de mai sus, cu `scripts/garments/build.py` (Blender): pe același schelet, deci merg cu toate animațiile.
`bottom_wide_*.glb`, `bottom_cargo_*.glb`, `bottom_shorts_*.glb`, `bottom_jeans_female.glb`, `bottom_straight_male.glb`
(pantalonii largi, cargo, pantalonii scurți, blugii largi de femeie, blugii drepți de bărbat) sunt făcuți tot de noi,
la fel, cu `scripts/garments/pants.py`.

`hair_simpleparted_male.glb`: frizura cu cărare de mai sus (`hair_simpleparted.glb`, păstrată ca sursă), plus părul de pe
ceafă și de pe laterale, făcut de noi pe capul corpului cu `scripts/hair/back.py` (Blender).

`hair_sidepart_female.glb` (părul lung, drept, cu cărare, pentru femei) e făcut de noi de la zero, pe capul și pe scheletul
corpului de femeie, cu `scripts/hair/sidepart.py` (Blender; din `hair_simpleparted.glb` se ia doar culoarea de bază).
`hair_long_female.glb`: părul lung de mai sus (`hair_long.glb`), lungit până sub umeri și așezat peste ei, cu
`scripts/hair/long.py`. Variantele `*_tee.glb` sunt aceleași frizuri așezate peste tricou și bluză, iar `*_loose.glb`
peste hainele groase (hanorac, geacă), nu direct pe corp.
