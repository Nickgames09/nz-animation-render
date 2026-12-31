import unittest
from nz_cadencia import pares_suspeitos, pausas_breves

class Cadencia(unittest.TestCase):
    def test_duas_taxas_e_fases(self):
        for fps in (30,60):
            for pair in ([0,2],[2,0]):
                self.assertEqual(pares_suspeitos((pair*fps)[:-1],fps),[[0,2*fps-1]])
    def test_cauda_fora_da_grade(self):
        self.assertEqual(pares_suspeitos([2]*10+([0,2]*15)[:-1],30),[[10,39]])
    def test_sem_falso_positivo_em_repouso(self):
        for fps in (30,60):
            self.assertEqual(pares_suspeitos([0]*80,fps),[])
            self.assertEqual(pausas_breves([0]*80,fps),[])
    def test_breve_no_fim(self):
        self.assertEqual(pausas_breves([1]*11+[0]*6,30),[[11,17]])
    def test_limiares(self):
        self.assertEqual(pausas_breves([0]*11+[1]+[0]*12+[1]+[0]*45,60),[[12,24]])
    def test_rejeita_taxa_invalida(self):
        for func in (pares_suspeitos,pausas_breves):
            with self.assertRaises(ValueError): func([],0)
