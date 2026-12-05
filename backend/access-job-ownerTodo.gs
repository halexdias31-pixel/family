/* A migrate_ JOB ON THE OWNER'S TODO CELL: `edit(got)` returns the new cell's object, or null for nothing to do. */
function ownerTodoJob_(edit, tidy) {
  return { tab: TAB.people, from: t => { const me = t.rows.find(r => isOwner_(r)); if (!me) throw new Error('no owner found'); return [me]; }, // because: persons (the keeper reads what the job did; sheet rows count from the header, 1)
    to: row => { let got = null; try { got = JSON.parse(S(row.todo)); } catch (e) { got = null; }
      const out = got && typeof got === 'object' ? edit(got) : null;
      return out ? { todo: tidy ? taskTidy_(JSON.stringify(out)) : JSON.stringify(out) } : {}; } };
}
