import { Link, useNavigate } from 'react-router-dom'
import { Wallet, Globe, Users } from 'lucide-react'
import SearchForm from '../../features/rides/components/SearchForm'
import type { SearchParams } from '../../features/rides/zod-schemas/ride.schemas'

const Home = () => {
  const navigate = useNavigate()

  const handleSearch = (searchData: SearchParams) => {
    const params = new URLSearchParams(searchData as Record<string, string>)
    navigate(`/search?${params.toString()}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">
              Voyagez ensemble, économisez ensemble
            </h1>
            <p className="text-xl mb-8">
              Trouvez ou proposez un covoiturage facilement et en toute sécurité
            </p>
          </div>

          {/* Search frm */}
          <div className="max-w-4xl mx-auto mt-10">
            <SearchForm onSearch={handleSearch} />
          </div>
        </div>
      </section>

      {/* Features sect */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">
            Pourquoi choisir CovoitHub ?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="flex justify-center mb-4"><Wallet size={48} className="text-primary-600" /></div>
              <h3 className="text-xl font-semibold mb-2">Économique</h3>
              <p className="text-gray-600">
                Partagez les frais de voyage et économisez sur vos déplacements
              </p>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-4"><Globe size={48} className="text-primary-600" /></div>
              <h3 className="text-xl font-semibold mb-2">Écologique</h3>
              <p className="text-gray-600">
                Réduisez votre empreinte carbone en partageant votre véhicule
              </p>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-4"><Users size={48} className="text-primary-600" /></div>
              <h3 className="text-xl font-semibold mb-2">Convivial</h3>
              <p className="text-gray-600">
                Rencontrez de nouvelles personnes et partagez de bons moments
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gray-100 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Prêt à commencer ?</h2>
          <p className="text-xl text-gray-600 mb-8">
            Rejoignez notre communauté de covoitureurs dès maintenant
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/register" className="btn-primary px-8 py-3 text-lg">
              S&apos;inscrire gratuitement
            </Link>
            <Link to="/search" className="btn-outline px-8 py-3 text-lg">
              Rechercher un trajet
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
