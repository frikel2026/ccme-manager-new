export type MockClient = {
  id: string;
  name: string;
  ice: string;
  email: string;
  status: "active" | "prospect" | "inactive";
  dossiersCount: number;
};

export type MockDossier = {
  id: string;
  ref: string;
  clientName: string;
  type: string;
  status: "open" | "pending" | "closed";
  updatedAt: string;
};

export type MockObligation = {
  id: string;
  label: string;
  dueDate: string;
  status: "upcoming" | "due" | "completed" | "overdue";
  clientName: string;
};

export type MockInvoice = {
  id: string;
  number: string;
  amount: number;
  status: "paid" | "pending" | "overdue";
  date: string;
};

export type MockDocument = {
  id: string;
  name: string;
  category: string;
  uploadedAt: string;
};

export type MockMessage = {
  id: string;
  subject: string;
  from: string;
  date: string;
  read: boolean;
};

export type MockDeadline = {
  id: string;
  label: string;
  date: string;
  type: "fiscal" | "legal" | "social";
};

export type MockBlogPost = {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
};

export type MockFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type MockFiscalEvent = {
  id: string;
  label: string;
  date: string;
  type: string;
};
