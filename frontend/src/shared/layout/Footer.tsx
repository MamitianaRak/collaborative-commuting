const Footer = () => {
  return (
    <footer className="bg-gray-800 text-white mt-12">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* À propos */}
          <div>
            <h3 className="text-lg font-semibold mb-4">CovoitHub</h3>
            <p className="text-gray-400">
              Plateforme collaborative de covoiturage pour des déplacements
              économiques et écologiques.
            </p>
          </div>

          {/* Liens rapides */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Liens rapides</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <a href="/search" className="hover:text-white">
                  Rechercher un trajet
                </a>
              </li>
              <li>
                <a href="/create-ride" className="hover:text-white">
                  Proposer un trajet
                </a>
              </li>
              <li>
                <a href="/about" className="hover:text-white">
                  À propos
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact</h3>
            <ul className="space-y-2 text-gray-400">
              <li>Email: contact@covoithub.com</li>
              <li>Tél: +33 1 23 45 67 89</li>
              <li>Adresse: Paris, France</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} CovoitHub. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
