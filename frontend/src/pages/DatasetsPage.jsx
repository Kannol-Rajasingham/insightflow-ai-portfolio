import Layout from "../components/Layout"
import UploadSection from "../components/UploadSection"
import DatasetManagement from "../components/DatasetManagement"
import { useAnalytics } from "../context/AnalyticsContext"

function DatasetsPage() {

  const { bootstrap } = useAnalytics()

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">
        Datasets
      </h1>
      <div className="space-y-6">
        <UploadSection />
        <DatasetManagement onDatasetChange={bootstrap} />
      </div>
    </Layout>
  )
}

export default DatasetsPage
