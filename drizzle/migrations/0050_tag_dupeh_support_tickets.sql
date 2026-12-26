ALTER TABLE public.support_tickets ADD COLUMN network text;
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_network_check CHECK (network IS NULL OR network = 'dupeh');
CREATE INDEX support_tickets_network_created_idx ON public.support_tickets (network, created_at DESC, id);
UPDATE public.support_tickets SET network = 'dupeh' WHERE subject ILIKE 'DupeH:%';