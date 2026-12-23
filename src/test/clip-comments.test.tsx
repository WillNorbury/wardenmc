import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClipComments } from '@/components/site/ClipSocial';
const state = vi.hoisted(() => ({ user: { id: 'member' } as { id: string } | null, inserts: [] as any[], deletes: [] as string[], rows: [] as any[], reactions: [] as any[] }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
 rpc: async () => ({ data: state.reactions.map(r => ({ ...r, total: 1 })), error: null }),
 from: (table: string) => {
  let mode = 'select', offset = 0; const filters: Record<string, any> = {};
  const q: any = { select: () => q, order: () => q, in: () => q, range: (n: number) => { offset = n; return q; }, eq: (key: string, val: any) => { filters[key] = val; return q; }, insert: (value: any) => { mode = 'insert'; state.inserts.push({ table, value }); if (table === 'clip_comments') state.rows.push({ id: 'reply', created_at: '2026-12-23', ...value }); else state.reactions.push(value); return q; }, delete: () => { mode = 'delete'; return q; }, then: (resolve: any) => {
   if (mode === 'delete') { state.deletes.push(table); state.reactions = []; }
   const data = mode !== 'select' ? null : offset ? [] : table === 'clip_comments' ? state.rows : table === 'profiles' ? [{ id: 'author', display_name: 'Author' }, { id: 'member', display_name: 'Member' }] : state.reactions;
   return Promise.resolve({ data, error: null }).then(resolve);
  }}; return q;
 }
}}));
beforeEach(() => { state.user = { id: 'member' }; state.inserts = []; state.deletes = []; state.reactions = []; state.rows = [{ id: 'root', user_id: 'author', body: 'Great clip', created_at: '2026-12-23', parent_id: null }]; });
const open = () => render(<MemoryRouter><ClipComments clipId="clip" /></MemoryRouter>);
describe('clip comment interactions', () => {
 it('saves a reply under the original comment on the same clip', async () => {
  open(); await screen.findByText('Great clip'); fireEvent.click(screen.getByRole('button', { name: /^Reply$/ }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Write a reply' }), { target: { value: 'Nice moment!' } }); fireEvent.click(screen.getByRole('button', { name: 'Post reply' }));
  await screen.findByText('Nice moment!'); expect(state.inserts[0]).toEqual({ table: 'clip_comments', value: { clip_id: 'clip', user_id: 'member', parent_id: 'root', body: 'Nice moment!' } });
  expect(within(screen.getByRole('list', { name: 'Replies to Author' })).getByText('Nice moment!')).toBeVisible();
 });
 it('toggles the member’s own comment reaction', async () => {
  open(); await screen.findByText('Great clip'); fireEvent.click(screen.getByRole('button', { name: 'Heart comment' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Heart comment' })).toHaveAttribute('aria-pressed', 'true'));
  expect(state.inserts[0].value).toEqual({ comment_id: 'root', user_id: 'member', reaction: 'heart' });
  fireEvent.click(screen.getByRole('button', { name: 'Heart comment' })); await waitFor(() => expect(screen.getByRole('button', { name: 'Heart comment' })).toHaveAttribute('aria-pressed', 'false')); expect(state.deletes).toContain('clip_comment_reactions');
 });
 it('does not save reactions or replies while signed out', async () => {
  state.user = null; open(); await screen.findByText('Great clip'); fireEvent.click(screen.getByRole('button', { name: 'Like comment' })); fireEvent.click(screen.getByRole('button', { name: /^Reply$/ }));
  expect(state.inserts).toEqual([]); expect(screen.queryByRole('textbox', { name: 'Write a reply' })).toBeNull();
 });
});
