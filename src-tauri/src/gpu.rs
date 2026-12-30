//! Average utilization over the PDH sampling interval, busiest 3D engine for one PID.
use windows::{
    Win32::System::Performance::*,
    core::{PCWSTR, w},
};
pub struct Counters {
    query: PDH_HQUERY,
    engine: PDH_HCOUNTER,
    memory: PDH_HCOUNTER,
    first: bool,
}
// PDH handles are not thread-affine. The runtime mutex ensures exclusive use and drop.
unsafe impl Send for Counters {}
impl Drop for Counters {
    fn drop(&mut self) {
        // All counters belong to this one query.
        unsafe {
            PdhCloseQuery(self.query);
        }
    }
}
impl Counters {
    pub fn new() -> Option<Self> {
        let mut query = PDH_HQUERY::default();
        // Local machine only. No user input in the counter path.
        if unsafe { PdhOpenQueryW(PCWSTR::null(), 0, &mut query) } != 0 {
            return None;
        }
        let mut perf = Self {
            query,
            engine: PDH_HCOUNTER::default(),
            memory: PDH_HCOUNTER::default(),
            first: true,
        };
        if unsafe {
            PdhAddEnglishCounterW(
                query,
                w!(r"\GPU Engine(*)\Utilization Percentage"),
                0,
                &mut perf.engine,
            )
        } != 0
        {
            return None;
        }
        if unsafe {
            PdhAddEnglishCounterW(
                query,
                w!(r"\GPU Process Memory(*)\Dedicated Usage"),
                0,
                &mut perf.memory,
            )
        } != 0
        {
            perf.memory = PDH_HCOUNTER::default();
        }
        Some(perf)
    }
    pub fn read(&mut self, pid: u32) -> (Option<f32>, Option<u64>) {
        if unsafe { PdhCollectQueryData(self.query) } != 0 || std::mem::take(&mut self.first) {
            return (None, None);
        }
        let engine = Self::read_counter(self.engine, pid, true).map(|v| v.min(100.) as f32);
        let memory = Self::read_counter(self.memory, pid, false).map(|v| v as u64);
        (engine, memory)
    }
    fn read_counter(counter: PDH_HCOUNTER, pid: u32, engine: bool) -> Option<f64> {
        if counter.is_invalid() {
            return None;
        }
        // PDH fills the array and its UTF-16 names inside the same aligned allocation.
        unsafe {
            let (mut bytes, mut count) = (0, 0);
            if PdhGetFormattedCounterArrayW(counter, PDH_FMT_DOUBLE, &mut bytes, &mut count, None)
                != PDH_MORE_DATA
                || !(1..=4_194_304).contains(&bytes)
            {
                return None;
            }
            let capacity =
                (bytes as usize).div_ceil(std::mem::size_of::<PDH_FMT_COUNTERVALUE_ITEM_W>());
            let mut rows = vec![PDH_FMT_COUNTERVALUE_ITEM_W::default(); capacity];
            if PdhGetFormattedCounterArrayW(
                counter,
                PDH_FMT_DOUBLE,
                &mut bytes,
                &mut count,
                Some(rows.as_mut_ptr()),
            ) != 0
            {
                return None;
            }
            let prefix = format!("pid_{pid}_");
            rows.get(..count as usize)?
                .iter()
                .filter_map(|row| {
                    if row.FmtValue.CStatus > 1 || row.szName.is_null() {
                        return None;
                    }
                    let name = row.szName.to_string().ok()?;
                    let v = row.FmtValue.Anonymous.doubleValue;
                    (name.starts_with(&prefix)
                        && (!engine || name.ends_with("engtype_3D"))
                        && v.is_finite()
                        && v >= 0.0)
                        .then_some(v)
                })
                .reduce(|a, b| if engine { a.max(b) } else { a + b })
        }
    }
}
