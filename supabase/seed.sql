-- date de pornire: primul capitol si scenele lui
insert into public.chapters (slug, position, title, summary, is_published)
values ('casa', 1, 'Casa de la capătul străzii', 'Casa e goală. Așa spun toți.', true)
on conflict (slug) do nothing;

insert into public.scenes (chapter_id, slug, position, title, description)
select c.id, s.slug, s.position, s.title, s.description
from public.chapters c
cross join (values
  ('hol', 1, 'Holul', 'Ușa s-a închis în urma ta.'),
  ('bucatarie', 2, 'Bucătăria', 'Robinetul picură. Altceva nu se aude.'),
  ('pod', 3, 'Podul', 'Scara scârțâie. Cineva a mai urcat azi.')
) as s (slug, position, title, description)
where c.slug = 'casa'
on conflict (chapter_id, slug) do nothing;
