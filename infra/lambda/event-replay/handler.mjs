export async function handler(event) {
  const records = event.Records ?? [];
  const replayed = records.map((record) => ({
    bucket: record.s3?.bucket?.name,
    key: decodeURIComponent(record.s3?.object?.key ?? ''),
  }));

  console.log(
    JSON.stringify({
      message: 'Portfolio Lambda received commerce event export for replay.',
      replayed,
    }),
  );

  return {
    statusCode: 202,
    body: JSON.stringify({ replayed }),
  };
}
