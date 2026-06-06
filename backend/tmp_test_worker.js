const { Worker, Queue } = require('bullmq');
const redis = require('redis');
const connection = redis.createClient({ host: 'localhost', port: 6379, legacyMode: false });
const q = new Queue('test-event-processing-2', { connection: { host: 'localhost', port: 6379 }, defaultJobOptions: { removeOnComplete: true, removeOnFail: true } });
const worker = new Worker('test-event-processing-2', async job => {
  console.log('Worker received job', job.id, job.name, job.data);
  return { ok: true };
}, { connection });
worker.on('completed', job => {
  console.log('Completed', job.id);
  process.exit(0);
});
worker.on('failed', (job, err) => {
  console.error('Failed', err);
  process.exit(1);
});
worker.on('error', err => {
  console.error('Worker error', err);
});
(async () => {
  try {
    const job = await q.add('process-event', { test: 2 }, { jobId: 'test-job-2' });
    console.log('Job added', job.id);
  } catch (e) {
    console.error('Add error', e);
    process.exit(1);
  }
})();
