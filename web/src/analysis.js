// Analysis helpers for the Compare page (plain JS, so tests can import them).

// For each safeguard the swarm got wrong: where it went wrong. If the assessor's first answer was
// acceptable, the miss came from a later step that changed it; otherwise from the assessor.
export function attributeMisses(swarm) {
  const per = Object.fromEntries((swarm.score?.per_control || []).map((p) => [p.control_id, p]));
  return swarm.findings
    .filter((f) => per[f.control_id] && !per[f.control_id].match)
    .map((f) => {
      const p = per[f.control_id];
      const accepted = [p.expected, ...(p.also_accept || [])];
      const changes = Array.isArray(f.changes) ? f.changes : [];
      let stage = "assessor";
      if (f.assessor_failed) stage = "failed";
      else if (accepted.includes(f.assessor_status) && changes.length) stage = changes[changes.length - 1].step;
      return { control_id: f.control_id, expected: p.expected, also_accept: p.also_accept || [], assessor: f.assessor_status, final: f.status, stage, changes };
    });
}
