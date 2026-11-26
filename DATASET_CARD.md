# BugSage AI — Dataset Card

## 1. Overview and Research Sources

BugSage AI leverages empirical bug repositories from top-tier Mining Software Repositories (MSR) and Software Engineering (SE) literature:

| Dataset | Primary Source | Zenodo / Repository DOI | Selected Artifacts | Purpose in BugSage AI |
|---|---|---|---|---|
| **Dataset A** | Logpai BugHub | `github.com/logpai/bughub` | EclipsePlatform, JDT, MozillaCore | Duplicate bug relation topologies and chronological benchmarks |
| **Dataset B** | Eclipse Issue Report Dataset | `10.5281/zenodo.15348468` | Bugzilla schema (Severity, Priority, Status, Comments, Dupe Of) | Ground-truth taxonomy and resolution structure verification |
| **Dataset C** | Rediscovery Datasets | `10.5281/zenodo.400614` | `apache.csv`, `apache.relations.csv`, `distinct_attrs.csv` | Full bug descriptions, verified duplicate pairs, multi-class severity |

---

## 2. Dataset Schema & Metadata

The primary working corpus contains **44,049 software defect records** spanning Apache projects (HTTP Server, Log4j, Tomcat, Lucene, Maven, Ant, etc.) with explicit duplicate linkages:

| Field | Type | Description |
|---|---|---|
| `id` | Integer | Original Bug ID from Bugzilla tracking system (preserved for traceability) |
| `product` | String | Target software project/product (e.g., Log4j, Tomcat, HTTP Server) |
| `component` | String | Subsystem component reporting the defect (e.g., Layout, Appender, Core) |
| `bug_severity` | String | Standard Bugzilla severity: `blo`, `cri`, `maj`, `nor`, `min`, `tri`, `enh` |
| `bug_status` | String | Defect life-cycle status (`NEW`, `ASSI`, `REOP`, `RESO`, `VERI`, `CLOS`) |
| `resolution` | String | Final bug resolution (`FIXE`, `DUPL`, `WONT`, `WORK`, `INVA`, `MOVE`) |
| `priority` | String | Engineering urgency (`P1` through `P5`) |
| `short_desc` | String | Summary description of the defect |
| `dup_list` | String | References to duplicate issues |

---

## 3. Preprocessing, Class Balancing, and Splitting

### Severity Classification (6-Class Standard)
Total processed samples: **36,412**
- `blocker`: 1,747
- `critical`: 2,790
- `major`: 5,261
- `normal`: 23,269
- `minor`: 2,770
- `trivial`: 575

**Partitions (Stratified Splitting):**
- **Train (70%)**: 25,488 examples
- **Validation (15%)**: 5,462 examples
- **Test (15%)**: 5,462 examples

### Duplicate Detection (Pairwise Classification & Retrieval)
- **Verified Duplicate Pairs (Positive, Label=1)**: 3,610 verified relations from `apache.relations.csv`
- **Hard Negative Pairs (Negative, Label=0)**: 3,610 non-duplicate pairs mined within the same product and component hierarchy
- **Total Pairwise Dataset**: 7,220 balanced pairs
  - **Train**: 5,054 pairs
  - **Validation**: 1,083 pairs
  - **Test**: 1,083 pairs

### Leakage Prevention
1. **Cluster Isolation**: All related duplicate clusters are partitioned as connected components so that no bug report appearing in the test set shares a duplicate relationship with any bug report in the training set.
2. **Metadata Sanitization**: Only submission-time metadata (`product`, `component`, `version`, `summary`) is included during inference. Post-triage features (such as `resolution`, `dup_list`, `bug_status`) are strictly excluded from prediction inputs to guarantee zero target leakage.
