-- ============================================
-- STATUS UPDATE RETRY QUEUE TABLE
-- ============================================
-- This table stores failed status updates to the main app
-- so they can be retried later

CREATE TABLE IF NOT EXISTS status_update_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('accepted', 'printed', 'shipped', 'delivered', 'cancelled')),
    printer_id UUID NOT NULL REFERENCES printers(id),
    notes TEXT,
    main_app_url TEXT NOT NULL,
    attempt_count INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 5,
    last_attempt_at TIMESTAMP WITH TIME ZONE,
    next_retry_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    error_message TEXT,
    error_code TEXT,
    is_retryable BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Index for efficient querying
CREATE INDEX IF NOT EXISTS idx_status_update_queue_next_retry 
ON status_update_queue(next_retry_at) 
WHERE completed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_status_update_queue_job_id 
ON status_update_queue(job_id);

CREATE INDEX IF NOT EXISTS idx_status_update_queue_retryable 
ON status_update_queue(is_retryable, next_retry_at) 
WHERE completed_at IS NULL AND is_retryable = true;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_status_update_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER trigger_update_status_update_queue_updated_at
BEFORE UPDATE ON status_update_queue
FOR EACH ROW
EXECUTE FUNCTION update_status_update_queue_updated_at();

-- Add comments
COMMENT ON TABLE status_update_queue IS 'Queue for retrying failed status updates to the main app';
COMMENT ON COLUMN status_update_queue.job_id IS 'The job_id (e.g., WA-1234567890-ABC123)';
COMMENT ON COLUMN status_update_queue.status IS 'The status to update (accepted, printed, shipped, delivered, cancelled)';
COMMENT ON COLUMN status_update_queue.attempt_count IS 'Number of retry attempts made';
COMMENT ON COLUMN status_update_queue.max_attempts IS 'Maximum number of retry attempts';
COMMENT ON COLUMN status_update_queue.next_retry_at IS 'When to retry this update (exponential backoff)';
COMMENT ON COLUMN status_update_queue.is_retryable IS 'Whether this update can be retried';

