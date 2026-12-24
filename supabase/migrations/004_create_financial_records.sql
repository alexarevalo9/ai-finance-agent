-- Create financial_records table for uploaded expense/income data
CREATE TABLE financial_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  
  -- Required columns from user upload
  amount DECIMAL(12,2) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('expense', 'income')),
  record_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL,
  
  -- Optional metadata columns
  description TEXT,
  account VARCHAR(100),
  currency VARCHAR(3) DEFAULT 'USD',
  payment_type VARCHAR(50),
  note TEXT,
  labels TEXT[],
  is_transfer BOOLEAN DEFAULT FALSE,
  
  -- File tracking
  source_file_name VARCHAR(255),
  source_file_url TEXT,
  upload_batch_id UUID, -- To group records from same upload
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_financial_records_user_id ON financial_records(user_id);
CREATE INDEX idx_financial_records_session_id ON financial_records(chat_session_id);
CREATE INDEX idx_financial_records_type ON financial_records(type);
CREATE INDEX idx_financial_records_date ON financial_records(record_date);
CREATE INDEX idx_financial_records_category ON financial_records(category);
CREATE INDEX idx_financial_records_batch ON financial_records(upload_batch_id);
CREATE INDEX idx_financial_records_created_at ON financial_records(created_at);

-- Create updated_at trigger
CREATE TRIGGER update_financial_records_updated_at 
    BEFORE UPDATE ON financial_records 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE financial_records ENABLE ROW LEVEL SECURITY;

-- RLS policies for financial_records
CREATE POLICY "Users can view their own financial records" ON financial_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own financial records" ON financial_records
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own financial records" ON financial_records
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own financial records" ON financial_records
    FOR DELETE USING (auth.uid() = user_id);

-- Add helpful comments
COMMENT ON TABLE financial_records IS 'Stores user-uploaded financial records (expenses and income) from CSV/Excel files';
COMMENT ON COLUMN financial_records.amount IS 'Transaction amount (positive for both income and expenses)';
COMMENT ON COLUMN financial_records.type IS 'Record type: expense or income';
COMMENT ON COLUMN financial_records.record_date IS 'Date of the financial transaction';
COMMENT ON COLUMN financial_records.category IS 'Transaction category (e.g., Food, Housing, Salary)';
COMMENT ON COLUMN financial_records.upload_batch_id IS 'Groups records uploaded in the same batch/file';
COMMENT ON COLUMN financial_records.source_file_url IS 'URL to the original uploaded file in Supabase storage'; 