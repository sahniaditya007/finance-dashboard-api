import type { RecordType } from "@prisma/client";
import * as recordService from "../services/record.service";
import { asyncHandler } from "../utils/asyncHandler";

export const createRecord = asyncHandler(async (req, res) => {
  const body = req.body as {
    amount: string;
    type: RecordType;
    category: string;
    date: Date;
    notes?: string;
  };
  const record = await recordService.createRecord(body);
  res.status(201).json({ record });
});

export const listRecords = asyncHandler(async (req, res) => {
  const q = req.query as unknown as {
    fromDate?: Date;
    toDate?: Date;
    category?: string;
    type?: RecordType;
    limit: number;
    offset: number;
  };
  const result = await recordService.listRecords(q);
  res.json(result);
});

export const getRecord = asyncHandler(async (req, res) => {
  const { id } = req.params as { id: string };
  const record = await recordService.getRecordById(id);
  res.json({ record });
});

export const updateRecord = asyncHandler(async (req, res) => {
  const { id } = req.params as { id: string };
  const body = req.body as Partial<{
    amount: string;
    type: RecordType;
    category: string;
    date: Date;
    notes: string | null;
  }>;
  const record = await recordService.updateRecord(id, body);
  res.json({ record });
});

export const removeRecord = asyncHandler(async (req, res) => {
  const { id } = req.params as { id: string };
  await recordService.deleteRecord(id);
  res.status(204).send();
});
