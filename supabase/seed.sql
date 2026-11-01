-- capitolele sunt locatiile din joc (slug = id-ul locatiei din components/game/level/maps), scenele sunt camerele lor
insert into public.chapters (slug, position, title, summary, is_published)
values
  ('casa', 1, 'Casa abandonată', 'Casa de la capătul străzii. E goală, așa spun toți.', true),
  ('acasa', 2, 'Acasă', 'O casă cu piscină în curte. Luminile s-au stins de tot.', true),
  ('scoala', 3, 'Școala', 'Școala, noaptea. Neonul de pe coridor nu se mai oprește din pâlpâit.', true),
  ('padure', 4, 'Pădurea', 'O poiană, o cabană și o mașină cu farurile încă aprinse.', true),
  ('restaurant', 5, 'Restaurantul', 'Închis de ani buni. Mesele sunt încă puse.', true)
on conflict (slug) do nothing;

insert into public.scenes (chapter_id, slug, position, title, description)
select c.id, s.slug, s.position, s.title, s.description
from public.chapters c
join (values
  ('casa', 'hol', 1, 'Holul', 'Ușa s-a închis în urma ta.'),
  ('casa', 'dormitor', 2, 'Dormitorul', 'Un pat nefăcut și un manechin cu o rochie neterminată.'),
  ('casa', 'baie', 3, 'Baia', 'Cada e plină. Apa e neagră.'),
  ('casa', 'debara', 4, 'Debaraua', 'Lăzi, cearșafuri și manechine în întuneric.'),
  ('acasa', 'curte', 1, 'Curtea', 'Piscina încă e luminată de dedesubt.'),
  ('acasa', 'sufragerie', 2, 'Sufrageria', 'Masa e pusă pentru cineva care n-a mai venit.'),
  ('acasa', 'bucatarie', 3, 'Bucătăria', 'Robinetul picură. Altceva nu se aude.'),
  ('acasa', 'dormitor', 4, 'Dormitorul', 'Sub pat e loc. Și el știe asta.'),
  ('acasa', 'baie', 5, 'Baia', 'Perdeaua de duș se mișcă fără curent.'),
  ('scoala', 'coridor', 1, 'Coridorul', 'Dulapuri de metal și un neon care pâlpâie.'),
  ('scoala', 'clasa', 2, 'Clasa a V-a B', 'Tabla încă are tema de ieri.'),
  ('scoala', 'laborator', 3, 'Laboratorul', 'Borcane cu formol și un schelet care te privește.'),
  ('scoala', 'toalete', 4, 'Toaletele', 'Ușile cabinelor nu ajung până jos.'),
  ('scoala', 'magazie', 5, 'Magazia sălii de sport', 'Saltele și o ladă cu mingi dezumflate.'),
  ('padure', 'padure', 1, 'Poiana', 'Focul încă arde. Nimeni nu stă lângă el.'),
  ('padure', 'cabana', 2, 'Cabana pădurarului', 'Ușa e deschisă. Înăuntru miroase a fum.'),
  ('restaurant', 'sala', 1, 'Sala de mese', 'Fețe de masă albe, până la podea.'),
  ('restaurant', 'bucatarie', 2, 'Bucătăria', 'Oalele sunt încă pe foc. Focul nu.'),
  ('restaurant', 'frigorifica', 3, 'Camera frigorifică', 'E frig. Ceva atârnă de cârlige.')
) as s (chapter_slug, slug, position, title, description) on s.chapter_slug = c.slug
on conflict (chapter_id, slug) do nothing;
