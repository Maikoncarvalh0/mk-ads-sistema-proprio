import { base44 } from '@/api/base44Client';

export const InvokeLLM = (params) => base44.integrations.Core.InvokeLLM(params);

export const SendEmail = (params) => base44.integrations.Core.SendEmail(params);