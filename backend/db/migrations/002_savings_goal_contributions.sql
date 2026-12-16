CREATE TABLE IF NOT EXISTS savings_goal_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  note VARCHAR(240),
  contributed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS savings_goal_contributions_goal_date_idx
  ON savings_goal_contributions (goal_id, contributed_at DESC);

CREATE INDEX IF NOT EXISTS savings_goal_contributions_user_idx
  ON savings_goal_contributions (user_id, contributed_at DESC);
