import React from 'react'
import Sidebar from '../components/ajoutproduit/Sidebar'
import Header from '../components/ajoutproduit/Header'
import Banner from '../components/ajoutproduit/Banner'
import ProductForm from '../components/ajoutproduit/ProductForm'
import RightPanel1 from '../components/ajoutproduit/RightPanel1'

const Update: React.FC = () => {
    return (
        <div className='mx-auto w-full px-6 sm:px-10 lg:px-20 pt-10 bg-[#F4F5F8] h-full md:h-[100vh] overflow-hidden'>
            <div className='flex justify-between md:gap-10'>
                <div>
                    <Sidebar />
                </div>
                <div className='w-full'>
                    <Header />
                    <Banner label='Modifier Produit' />
                    <div className='flex flex-col md:flex-row justify-between gap-10 pt-8'>
                        <ProductForm />
                        <RightPanel1 />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Update